import { NotFoundException } from '@nestjs/common';
import { ProfileService } from './profile.service';

describe('ProfileService', () => {
  let service: ProfileService;
  let prismaMock: any;
  let auditMock: any;
  let storageMock: any;

  beforeEach(() => {
    prismaMock = {
      user: {
        findUnique: jest.fn(),
      },
      userProfile: {
        upsert: jest.fn(),
        findUnique: jest.fn(),
      },
    };
    auditMock = {
      log: jest.fn().mockResolvedValue(undefined),
    };
    storageMock = {
      createPresignedAvatarUpload: jest.fn(),
      createPresignedAvatarDownload: jest.fn().mockResolvedValue(null),
    };
    service = new ProfileService(prismaMock, auditMock, storageMock);
  });

  it('returns profile mapped for frontend UserProfile', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'maya@example.com',
      emailVerified: true,
      deletedAt: null,
      profile: {
        displayName: 'Maya',
        age: 27,
        heightCm: 166,
        weightKg: 59,
        cycleLength: 29,
        periodDuration: 5,
        goals: ['Cycle Regularity'],
        wellnessScore: 84,
        onboarded: true,
        avatarUrl: null,
      },
      _count: { assessments: 1 },
    });

    const profile = await service.getProfile('user-1');
    expect(profile.name).toBe('Maya');
    expect(profile.hasCompletedAssessment).toBe(true);
    expect(profile.onboarded).toBe(true);
  });

  it('updates profile and logs audit event', async () => {
    prismaMock.user.findUnique
      .mockResolvedValueOnce({ id: 'user-1', deletedAt: null })
      .mockResolvedValueOnce({
        id: 'user-1',
        email: 'maya@example.com',
        emailVerified: true,
        deletedAt: null,
        profile: {
          displayName: 'Maya Updated',
          age: 28,
          heightCm: 165,
          weightKg: 60,
          cycleLength: 29,
          periodDuration: 5,
          goals: ['Better Sleep'],
          wellnessScore: 80,
          onboarded: true,
          avatarUrl: null,
        },
        _count: { assessments: 0 },
      });

    const updated = await service.updateProfile(
      'user-1',
      { name: 'Maya Updated', age: 28, goals: ['Better Sleep'], onboarded: true },
      { ipAddress: '127.0.0.1' },
    );

    expect(prismaMock.userProfile.upsert).toHaveBeenCalledTimes(1);
    expect(auditMock.log).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user-1', action: 'profile.updated' }),
    );
    expect(updated.name).toBe('Maya Updated');
  });

  it('throws NotFoundException when user does not exist', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    await expect(service.getProfile('missing')).rejects.toThrow(NotFoundException);
  });
});
