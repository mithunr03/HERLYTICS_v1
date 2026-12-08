import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { RequestContextMeta } from '../auth/auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import {
  AdminAuditLogsQueryDto,
  AdminPaginationQueryDto,
} from './dto/admin-query.dto';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly storageService: StorageService,
  ) {}

  async listUsers(query: AdminPaginationQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          role: true,
          emailVerified: true,
          createdAt: true,
          deletedAt: true,
        },
      }),
      this.prisma.user.count(),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async disableUser(
    adminUserId: string,
    targetUserId: string,
    meta: RequestContextMeta,
  ) {
    if (adminUserId === targetUserId) {
      throw new BadRequestException('Admins cannot disable their own account.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, deletedAt: true },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: targetUserId },
        data: { deletedAt: new Date() },
      });
      await tx.refreshToken.updateMany({
        where: { userId: targetUserId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });

    await this.auditService.log({
      userId: adminUserId,
      action: 'admin.user_disabled',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      metadata: { targetUserId },
    });

    return { id: targetUserId, disabled: true };
  }

  async forceDeleteUser(
    adminUserId: string,
    targetUserId: string,
    meta: RequestContextMeta,
  ) {
    if (adminUserId === targetUserId) {
      throw new BadRequestException('Admins cannot delete their own account.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        profile: { select: { avatarKey: true } },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    const avatarKey = user.profile?.avatarKey ?? null;

    await this.prisma.$transaction(async (tx) => {
      await tx.auditLog.updateMany({
        where: { userId: targetUserId },
        data: {
          userId: null,
          ipAddress: null,
          userAgent: null,
          metadata: { anonymized: true },
        },
      });

      await tx.user.delete({
        where: { id: targetUserId },
      });
    });

    if (avatarKey) {
      await this.storageService.deleteObject(avatarKey).catch(() => undefined);
    }

    await this.auditService.log({
      userId: adminUserId,
      action: 'admin.user_deleted',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      metadata: { targetUserId },
    });

    return { id: targetUserId, deleted: true };
  }

  async getAnonymizedAnalytics() {
    const [
      totalUsers,
      activeUsers,
      totalAssessments,
      totalCycleLogs,
      screeningBreakdown,
      riskBreakdown,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.assessmentSubmission.count(),
      this.prisma.cycleLog.count(),
      this.prisma.riskResult.groupBy({
        by: ['screeningCategory'],
        _count: { _all: true },
      }),
      this.prisma.riskResult.groupBy({
        by: ['riskCategory'],
        _count: { _all: true },
      }),
    ]);

    return {
      generatedAt: new Date().toISOString(),
      totals: {
        totalUsers,
        activeUsers,
        totalAssessments,
        totalCycleLogs,
      },
      screeningCategoryDistribution: screeningBreakdown.map((row) => ({
        category: row.screeningCategory,
        count: row._count._all,
      })),
      riskCategoryDistribution: riskBreakdown.map((row) => ({
        category: row.riskCategory,
        count: row._count._all,
      })),
    };
  }

  async listAuditLogs(query: AdminAuditLogsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;

    const where = query.action?.trim()
      ? { action: query.action.trim() }
      : undefined;

    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { timestamp: 'desc' },
        select: {
          id: true,
          userId: true,
          assessmentId: true,
          action: true,
          timestamp: true,
          metadata: true,
        },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }
}
