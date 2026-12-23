import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuditService } from '../audit/audit.service';
import { RequestContextMeta } from '../auth/auth.service';
import { PhiEncryptionService } from '../common/crypto/phi-encryption.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { DeleteAccountDto } from './dto/delete-account.dto';

@Injectable()
export class GdprService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly phiEncryption: PhiEncryptionService,
    private readonly auditService: AuditService,
    private readonly storageService: StorageService,
  ) {}

  async exportUserData(userId: string, meta: RequestContextMeta) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        emailVerified: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        deletedAt: true,
        profile: {
          select: {
            displayName: true,
            dateOfBirth: true,
            age: true,
            heightCm: true,
            weightKg: true,
            cycleLength: true,
            periodDuration: true,
            onboarded: true,
            wellnessScore: true,
            goals: true,
            avatarKey: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        assessments: {
          orderBy: { submittedAt: 'desc' },
          include: { result: true },
        },
        cycleLogs: {
          orderBy: { periodStart: 'desc' },
        },
        recipeFavorites: {
          orderBy: { savedAt: 'desc' },
          include: {
            recipe: {
              select: { id: true, title: true, category: true },
            },
          },
        },
        auditLogs: {
          orderBy: { timestamp: 'desc' },
          select: {
            id: true,
            action: true,
            timestamp: true,
            metadata: true,
          },
        },
      },
    });

    if (!user || user.deletedAt !== null) {
      throw new NotFoundException('User account not found.');
    }

    const decryptedAssessments = user.assessments.map((sub) => ({
      id: sub.id,
      submittedAt: sub.submittedAt,
      schemaVersion: sub.schemaVersion,
      scoringVersion: sub.scoringVersion,
      answers: this.phiEncryption.decryptJson(sub.encryptedAnswers),
      result: sub.result
        ? {
            computedAt: sub.result.computedAt,
            scoringVersion: sub.result.scoringVersion,
            screeningCategory: sub.result.screeningCategory,
            riskCategory: sub.result.riskCategory,
            numericScore: sub.result.numericScore,
            disclaimer: sub.result.disclaimer,
            details: this.phiEncryption.decryptJson(sub.result.encryptedResult),
          }
        : null,
    }));

    await this.auditService.log({
      userId,
      action: 'data.exported',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return {
      exportedAt: new Date().toISOString(),
      account: {
        id: user.id,
        email: user.email,
        emailVerified: user.emailVerified,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      profile: user.profile,
      assessments: decryptedAssessments,
      cycleLogs: user.cycleLogs,
      recipeFavorites: user.recipeFavorites,
      auditLogs: user.auditLogs,
    };
  }

  async deleteAccount(
    userId: string,
    dto: DeleteAccountDto,
    meta: RequestContextMeta,
  ): Promise<{ deleted: true; message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        passwordHash: true,
        deletedAt: true,
        profile: {
          select: { avatarKey: true },
        },
      },
    });

    if (!user || user.deletedAt !== null) {
      throw new NotFoundException('User account not found.');
    }

    if (!user.passwordHash) {
      throw new UnauthorizedException(
        'This account uses Google Sign-In. Please set a password via Forgot Password before confirming password deletion.',
      );
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      await this.auditService.log({
        userId,
        action: 'account.delete_failed',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        metadata: { reason: 'invalid_password' },
      });
      throw new UnauthorizedException('Password verification failed.');
    }

    const avatarKey = user.profile?.avatarKey ?? null;

    await this.prisma.$transaction(async (tx) => {
      // Anonymize existing audit logs before deleting user so no PII remains linked
      await tx.auditLog.updateMany({
        where: { userId },
        data: {
          userId: null,
          ipAddress: null,
          userAgent: null,
          metadata: { anonymized: true },
        },
      });

      // Cascade-deletes profile, tokens, assessments, results, cycle logs, and favorites
      await tx.user.delete({
        where: { id: userId },
      });

      await tx.auditLog.create({
        data: {
          userId: null,
          action: 'account.deleted',
          metadata: { anonymized: true },
        },
      });
    });

    if (avatarKey) {
      await this.storageService.deleteObject(avatarKey).catch(() => undefined);
    }

    return {
      deleted: true,
      message: 'Your account and personal data have been permanently deleted.',
    };
  }
}
