import {
  ConflictException,
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { AuditService } from '../audit/audit.service';
import { EmailService } from '../email/email.service';
import { PrismaService } from '../prisma/prisma.service';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { GoogleLoginDto } from './dto/google-login.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';

export interface RequestContextMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

const BCRYPT_COST = 12;
const EMAIL_VERIFICATION_TTL_HOURS = 24;
const PASSWORD_RESET_TTL_HOURS = 1;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
    private readonly emailService: EmailService,
  ) {}

  private hashToken(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private signAccessToken(user: { id: string; email: string; role: string }): string {
    return this.jwtService.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
  }

  private getRefreshExpiryDate(): Date {
    const days = this.configService.get<number>('JWT_REFRESH_TTL_DAYS', 7);
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  }

  async register(dto: RegisterDto, meta: RequestContextMeta) {
    const email = this.normalizeEmail(dto.email);
    const existing = await this.prisma.user.findUnique({ where: { email } });

    if (existing) {
      await this.auditService.log({
        action: 'auth.register_conflict',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });
      throw new ConflictException('An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_COST);
    const rawVerificationToken = randomBytes(32).toString('hex');
    const verificationTokenHash = this.hashToken(rawVerificationToken);
    const verificationExpiresAt = new Date(
      Date.now() + EMAIL_VERIFICATION_TTL_HOURS * 60 * 60 * 1000,
    );

    const createdUser = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          emailVerified: false,
          profile: {
            create: {
              displayName: dto.name.trim(),
              goals: [],
            },
          },
        },
        select: {
          id: true,
          email: true,
          role: true,
          emailVerified: true,
          profile: {
            select: {
              displayName: true,
            },
          },
        },
      });

      await tx.emailVerificationToken.create({
        data: {
          userId: user.id,
          tokenHash: verificationTokenHash,
          expiresAt: verificationExpiresAt,
        },
      });

      return user;
    });

    await this.auditService.log({
      userId: createdUser.id,
      action: 'auth.register',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    await this.emailService
      .sendVerificationEmail(createdUser.email, rawVerificationToken)
      .catch(() => undefined);

    const isProd = this.configService.get<string>('NODE_ENV') === 'production';

    return {
      message: 'Account created. Please verify your email address.',
      user: {
        id: createdUser.id,
        email: createdUser.email,
        name: createdUser.profile?.displayName ?? dto.name.trim(),
        role: createdUser.role,
        emailVerified: createdUser.emailVerified,
      },
      // Email delivery is implemented in Step 7; expose token only in non-production for local verification testing.
      ...(isProd ? {} : { devVerificationToken: rawVerificationToken }),
    };
  }

  async login(dto: LoginDto, meta: RequestContextMeta) {
    const email = this.normalizeEmail(dto.email);
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        profile: {
          select: { displayName: true },
        },
      },
    });

    if (!user || user.deletedAt !== null) {
      await this.auditService.log({
        action: 'auth.login_failed',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        metadata: { reason: 'user_not_found' },
      });
      throw new UnauthorizedException('Invalid email or password.');
    }

    if (!user.passwordHash) {
      await this.auditService.log({
        userId: user.id,
        action: 'auth.login_failed',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        metadata: { reason: 'google_only_account' },
      });
      throw new UnauthorizedException(
        'This account uses Google Sign-In. Please click Continue with Google.',
      );
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      await this.auditService.log({
        userId: user.id,
        action: 'auth.login_failed',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        metadata: { reason: 'invalid_password' },
      });
      throw new UnauthorizedException('Invalid email or password.');
    }

    return this.issueSession(user, meta, 'auth.login');
  }

  private async issueSession(
    user: {
      id: string;
      email: string;
      role: string;
      emailVerified: boolean;
      profile?: { displayName: string } | null;
    },
    meta: RequestContextMeta,
    auditAction: string,
  ) {
    const rawRefreshToken = randomBytes(32).toString('hex');
    const refreshTokenHash = this.hashToken(rawRefreshToken);
    const familyId = randomUUID();
    const expiresAt = this.getRefreshExpiryDate();

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: refreshTokenHash,
        familyId,
        expiresAt,
      },
    });

    const accessToken = this.signAccessToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    await this.auditService.log({
      userId: user.id,
      action: auditAction,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.profile?.displayName ?? '',
        role: user.role,
        emailVerified: user.emailVerified,
      },
    };
  }

  async googleLogin(dto: GoogleLoginDto, meta: RequestContextMeta) {
    const configuredClientId = this.configService
      .get<string>('GOOGLE_CLIENT_ID', '')
      .trim();

    if (
      !configuredClientId ||
      configuredClientId.startsWith('replace_with_')
    ) {
      throw new BadRequestException(
        'Google Sign-In is not configured on the server yet. Add GOOGLE_CLIENT_ID in herlytics-api/.env.',
      );
    }

    // 1. Verify token audience with Google tokeninfo endpoint
    const tokenInfoRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(dto.accessToken)}`,
    );
    if (!tokenInfoRes.ok) {
      throw new UnauthorizedException('Google sign-in token is invalid or expired.');
    }
    const tokenInfo = (await tokenInfoRes.json()) as {
      aud?: string;
      azp?: string;
      sub?: string;
    };

    const tokenAudience = tokenInfo.aud || tokenInfo.azp;
    if (tokenAudience !== configuredClientId) {
      throw new UnauthorizedException(
        'Google token audience does not match this application.',
      );
    }

    // 2. Fetch verified user profile from Google userinfo endpoint
    const userInfoRes = await fetch(
      'https://www.googleapis.com/oauth2/v3/userinfo',
      {
        headers: { Authorization: `Bearer ${dto.accessToken}` },
      },
    );
    if (!userInfoRes.ok) {
      throw new UnauthorizedException('Unable to read Google account profile.');
    }
    const profileData = (await userInfoRes.json()) as {
      sub?: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };

    if (!profileData.sub || !profileData.email || !profileData.email_verified) {
      throw new UnauthorizedException(
        'Your Google account must have a verified email address.',
      );
    }

    const email = this.normalizeEmail(profileData.email);
    const displayName =
      profileData.name?.trim() || email.split('@')[0] || 'HerLytics Member';

    let user = await this.prisma.user.findFirst({
      where: {
        OR: [{ googleId: profileData.sub }, { email }],
      },
      include: {
        profile: {
          select: { displayName: true },
        },
      },
    });

    if (user && user.deletedAt !== null) {
      throw new UnauthorizedException('This account has been deactivated.');
    }

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email,
          googleId: profileData.sub,
          passwordHash: null,
          emailVerified: true,
          profile: {
            create: {
              displayName,
              avatarUrl: profileData.picture ?? null,
              goals: [],
            },
          },
        },
        include: {
          profile: {
            select: { displayName: true },
          },
        },
      });
    } else if (!user.googleId || !user.emailVerified) {
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: user.googleId ?? profileData.sub,
          emailVerified: true,
        },
        include: {
          profile: {
            select: { displayName: true },
          },
        },
      });
    }

    return this.issueSession(user, meta, 'auth.google_login');
  }

  async refresh(rawRefreshToken: string | undefined, meta: RequestContextMeta) {
    if (!rawRefreshToken) {
      throw new UnauthorizedException('Refresh token is missing.');
    }

    const tokenHash = this.hashToken(rawRefreshToken);
    const existing = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            deletedAt: true,
          },
        },
      },
    });

    if (!existing) {
      await this.auditService.log({
        action: 'auth.refresh_failed',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        metadata: { reason: 'unknown_token' },
      });
      throw new UnauthorizedException('Invalid refresh token.');
    }

    // Reuse detection: revoked token presented again -> revoke entire token family.
    if (existing.revokedAt !== null) {
      await this.prisma.refreshToken.updateMany({
        where: { familyId: existing.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });

      await this.auditService.log({
        userId: existing.userId,
        action: 'auth.refresh_reuse_detected',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        metadata: { familyId: existing.familyId },
      });

      throw new UnauthorizedException('Refresh token reuse detected.');
    }

    if (
      existing.expiresAt <= new Date() ||
      existing.user.deletedAt !== null
    ) {
      await this.prisma.refreshToken.update({
        where: { id: existing.id },
        data: { revokedAt: new Date() },
      });

      await this.auditService.log({
        userId: existing.userId,
        action: 'auth.refresh_failed',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        metadata: { reason: 'expired_or_deleted' },
      });

      throw new UnauthorizedException('Refresh token expired.');
    }

    const nextRawToken = randomBytes(32).toString('hex');
    const nextTokenHash = this.hashToken(nextRawToken);
    const nextTokenId = randomUUID();
    const nextExpiresAt = this.getRefreshExpiryDate();

    await this.prisma.$transaction(async (tx) => {
      await tx.refreshToken.create({
        data: {
          id: nextTokenId,
          userId: existing.userId,
          tokenHash: nextTokenHash,
          familyId: existing.familyId,
          expiresAt: nextExpiresAt,
        },
      });

      await tx.refreshToken.update({
        where: { id: existing.id },
        data: {
          revokedAt: new Date(),
          replacedByTokenId: nextTokenId,
        },
      });
    });

    const accessToken = this.signAccessToken({
      id: existing.user.id,
      email: existing.user.email,
      role: existing.user.role,
    });

    await this.auditService.log({
      userId: existing.userId,
      action: 'auth.refresh',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return {
      accessToken,
      refreshToken: nextRawToken,
    };
  }

  async logout(
    rawRefreshToken: string | undefined,
    meta: RequestContextMeta,
  ): Promise<void> {
    if (!rawRefreshToken) {
      return;
    }

    const tokenHash = this.hashToken(rawRefreshToken);
    const existing = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, revokedAt: true },
    });

    if (existing) {
      if (!existing.revokedAt) {
        await this.prisma.refreshToken.update({
          where: { id: existing.id },
          data: { revokedAt: new Date() },
        });
      }

      await this.auditService.log({
        userId: existing.userId,
        action: 'auth.logout',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });
    }
  }

  async verifyEmail(dto: VerifyEmailDto, meta: RequestContextMeta) {
    const tokenHash = this.hashToken(dto.token);
    const record = await this.prisma.emailVerificationToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        usedAt: true,
        expiresAt: true,
      },
    });

    if (!record || record.usedAt !== null || record.expiresAt <= new Date()) {
      await this.auditService.log({
        userId: record?.userId ?? null,
        action: 'auth.email_verification_failed',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });
      throw new BadRequestException('Invalid or expired verification token.');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.emailVerificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      });

      await tx.user.update({
        where: { id: record.userId },
        data: { emailVerified: true },
      });
    });

    await this.auditService.log({
      userId: record.userId,
      action: 'auth.email_verified',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return { message: 'Email verified successfully.' };
  }

  async forgotPassword(dto: ForgotPasswordDto, meta: RequestContextMeta) {
    const email = this.normalizeEmail(dto.email);
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, deletedAt: true },
    });

    if (user && user.deletedAt === null) {
      const rawToken = randomBytes(32).toString('hex');
      const tokenHash = this.hashToken(rawToken);
      const expiresAt = new Date(
        Date.now() + PASSWORD_RESET_TTL_HOURS * 60 * 60 * 1000,
      );

      await this.prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });

      await this.auditService.log({
        userId: user.id,
        action: 'auth.password_reset_requested',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });

      await this.emailService
        .sendPasswordResetEmail(user.email, rawToken)
        .catch(() => undefined);
    }

    return {
      message:
        'If an account exists for this email, a password reset link has been sent.',
    };
  }

  async resetPassword(dto: ResetPasswordDto, meta: RequestContextMeta) {
    const tokenHash = this.hashToken(dto.token);
    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        usedAt: true,
        expiresAt: true,
      },
    });

    if (!record || record.usedAt !== null || record.expiresAt <= new Date()) {
      await this.auditService.log({
        userId: record?.userId ?? null,
        action: 'auth.password_reset_failed',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });
      throw new BadRequestException('Invalid or expired password reset token.');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, BCRYPT_COST);

    await this.prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      });

      await tx.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      });

      // Revoke all active refresh tokens after password reset
      await tx.refreshToken.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });

    await this.auditService.log({
      userId: record.userId,
      action: 'auth.password_reset_completed',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return { message: 'Password has been reset successfully.' };
  }
}
