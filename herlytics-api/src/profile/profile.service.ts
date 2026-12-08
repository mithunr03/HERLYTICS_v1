import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { RequestContextMeta } from '../auth/auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { PresignAvatarDto } from './dto/presign-avatar.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

export interface ProfileResponse {
  id: string;
  email: string;
  emailVerified: boolean;
  name: string;
  age: number;
  heightCm: number;
  weightKg: number;
  cycleLength: number;
  periodDuration: number;
  goals: string[];
  wellnessScore: number;
  onboarded: boolean;
  avatarUrl?: string;
  hasCompletedAssessment: boolean;
}

@Injectable()
export class ProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly storageService: StorageService,
  ) {}

  async getProfile(userId: string): Promise<ProfileResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        emailVerified: true,
        deletedAt: true,
        profile: true,
        _count: {
          select: { assessments: true },
        },
      },
    });

    if (!user || user.deletedAt !== null) {
      throw new NotFoundException('User profile not found.');
    }

    const p = user.profile;
    let resolvedAvatarUrl = p?.avatarUrl ?? undefined;
    if (p?.avatarKey) {
      const signed = await this.storageService.createPresignedAvatarDownload(
        p.avatarKey,
      );
      if (signed) {
        resolvedAvatarUrl = signed;
      }
    }

    return {
      id: user.id,
      email: user.email,
      emailVerified: user.emailVerified,
      name: p?.displayName ?? '',
      age: p?.age ?? 26,
      heightCm: p?.heightCm ?? 165,
      weightKg: p?.weightKg ?? 60,
      cycleLength: p?.cycleLength ?? 29,
      periodDuration: p?.periodDuration ?? 5,
      goals: p?.goals ?? [],
      wellnessScore: p?.wellnessScore ?? 80,
      onboarded: p?.onboarded ?? false,
      avatarUrl: resolvedAvatarUrl,
      hasCompletedAssessment: user._count.assessments > 0,
    };
  }

  async presignAvatarUpload(userId: string, dto: PresignAvatarDto) {
    return this.storageService.createPresignedAvatarUpload(
      userId,
      dto.contentType,
      dto.sizeBytes,
    );
  }

  async confirmAvatarUpload(
    userId: string,
    objectKey: string,
    meta: RequestContextMeta,
  ) {
    const expectedPrefix = `avatars/${userId}/`;
    if (!objectKey.startsWith(expectedPrefix) || objectKey.includes('..')) {
      throw new BadRequestException('Invalid avatar object key for user.');
    }

    await this.prisma.userProfile.upsert({
      where: { userId },
      create: {
        userId,
        displayName: '',
        avatarKey: objectKey,
        goals: [],
      },
      update: {
        avatarKey: objectKey,
      },
    });

    await this.auditService.log({
      userId,
      action: 'profile.avatar_updated',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    const avatarUrl =
      await this.storageService.createPresignedAvatarDownload(objectKey);

    return { objectKey, avatarUrl };
  }

  async getAvatarUrl(userId: string) {
    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },
      select: { avatarKey: true },
    });

    if (!profile?.avatarKey) {
      throw new NotFoundException('No uploaded avatar found.');
    }

    const avatarUrl = await this.storageService.createPresignedAvatarDownload(
      profile.avatarKey,
    );
    if (!avatarUrl) {
      throw new NotFoundException('Avatar storage is not configured.');
    }

    return { avatarUrl };
  }

  async updateProfile(
    userId: string,
    dto: UpdateProfileDto,
    meta: RequestContextMeta,
  ): Promise<ProfileResponse> {
    const existingUser = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, deletedAt: true },
    });

    if (!existingUser || existingUser.deletedAt !== null) {
      throw new NotFoundException('User not found.');
    }

    await this.prisma.userProfile.upsert({
      where: { userId },
      create: {
        userId,
        displayName: dto.name?.trim() ?? '',
        age: dto.age,
        heightCm: dto.heightCm,
        weightKg: dto.weightKg,
        cycleLength: dto.cycleLength ?? 29,
        periodDuration: dto.periodDuration ?? 5,
        goals: dto.goals ?? [],
        onboarded: dto.onboarded ?? false,
      },
      update: {
        ...(dto.name !== undefined ? { displayName: dto.name.trim() } : {}),
        ...(dto.age !== undefined ? { age: dto.age } : {}),
        ...(dto.heightCm !== undefined ? { heightCm: dto.heightCm } : {}),
        ...(dto.weightKg !== undefined ? { weightKg: dto.weightKg } : {}),
        ...(dto.cycleLength !== undefined
          ? { cycleLength: dto.cycleLength }
          : {}),
        ...(dto.periodDuration !== undefined
          ? { periodDuration: dto.periodDuration }
          : {}),
        ...(dto.goals !== undefined ? { goals: dto.goals } : {}),
        ...(dto.onboarded !== undefined ? { onboarded: dto.onboarded } : {}),
      },
    });

    await this.auditService.log({
      userId,
      action: 'profile.updated',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      metadata: {
        updatedFields: Object.keys(dto),
      },
    });

    return this.getProfile(userId);
  }
}
