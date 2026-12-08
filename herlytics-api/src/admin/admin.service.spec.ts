import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdminService } from './admin.service';

describe('AdminService & RolesGuard', () => {
  let service: AdminService;
  let prismaMock: any;
  let auditMock: any;
  let storageMock: any;

  beforeEach(() => {
    prismaMock = {
      user: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        count: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      refreshToken: {
        updateMany: jest.fn(),
      },
      auditLog: {
        findMany: jest.fn(),
        count: jest.fn(),
        updateMany: jest.fn(),
      },
      assessmentSubmission: {
        count: jest.fn(),
      },
      cycleLog: {
        count: jest.fn(),
      },
      riskResult: {
        groupBy: jest.fn(),
      },
      $transaction: jest.fn(async (cb: any) => cb(prismaMock)),
    };
    auditMock = { log: jest.fn().mockResolvedValue(undefined) };
    storageMock = { deleteObject: jest.fn().mockResolvedValue(undefined) };
    service = new AdminService(prismaMock, auditMock, storageMock);
  });

  it('RolesGuard blocks non-ADMIN users based on live DB role', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['ADMIN']),
    } as unknown as Reflector;
    prismaMock.user.findUnique.mockResolvedValue({
      role: 'USER',
      deletedAt: null,
    });

    const guard = new RolesGuard(reflector, prismaMock);
    const ctx = {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ user: { userId: 'user-1', role: 'USER' } }),
      }),
    } as any;

    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
  });

  it('prevents admins from disabling or deleting their own account', async () => {
    await expect(
      service.disableUser('admin-1', 'admin-1', {}),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.forceDeleteUser('admin-1', 'admin-1', {}),
    ).rejects.toThrow(BadRequestException);
  });

  it('returns anonymized aggregate analytics without raw health records', async () => {
    prismaMock.user.count.mockResolvedValueOnce(10).mockResolvedValueOnce(9);
    prismaMock.assessmentSubmission.count.mockResolvedValue(14);
    prismaMock.cycleLog.count.mockResolvedValue(22);
    prismaMock.riskResult.groupBy
      .mockResolvedValueOnce([
        { screeningCategory: 'routine_monitoring', _count: { _all: 8 } },
        { screeningCategory: 'discuss_with_doctor', _count: { _all: 6 } },
      ])
      .mockResolvedValueOnce([
        { riskCategory: 'Lower estimated risk', _count: { _all: 8 } },
        { riskCategory: 'Moderate estimated risk', _count: { _all: 6 } },
      ]);

    const analytics = await service.getAnonymizedAnalytics();

    expect(analytics.totals).toEqual({
      totalUsers: 10,
      activeUsers: 9,
      totalAssessments: 14,
      totalCycleLogs: 22,
    });
    expect(analytics.screeningCategoryDistribution).toHaveLength(2);
    expect(JSON.stringify(analytics)).not.toContain('encryptedAnswers');
  });
});
