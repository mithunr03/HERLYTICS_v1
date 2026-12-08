import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { PhiEncryptionService } from '../common/crypto/phi-encryption.service';
import { GdprService } from './gdpr.service';

describe('GdprService', () => {
  let service: GdprService;
  let prismaMock: any;
  let phiEncryption: PhiEncryptionService;
  let auditMock: any;
  let storageMock: any;

  beforeEach(() => {
    const configMock = {
      getOrThrow: jest
        .fn()
        .mockReturnValue(
          '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
        ),
    } as unknown as ConfigService;
    phiEncryption = new PhiEncryptionService(configMock);

    prismaMock = {
      user: {
        findUnique: jest.fn(),
        delete: jest.fn(),
      },
      auditLog: {
        updateMany: jest.fn(),
        create: jest.fn(),
      },
      $transaction: jest.fn(async (cb: any) => cb(prismaMock)),
    };

    auditMock = {
      log: jest.fn().mockResolvedValue(undefined),
    };

    storageMock = {
      deleteObject: jest.fn().mockResolvedValue(undefined),
    };

    service = new GdprService(
      prismaMock,
      phiEncryption,
      auditMock,
      storageMock,
    );
  });

  it('exports user-scoped data with decrypted assessments and logs data.exported', async () => {
    const encAnswers = phiEncryption.encryptJson({ age: 27, weightKg: 60 });
    const encResult = phiEncryption.encryptJson({ numericScreeningScore: 20 });

    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'maya@example.com',
      emailVerified: true,
      role: 'USER',
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
      profile: { displayName: 'Maya' },
      assessments: [
        {
          id: 'sub-1',
          submittedAt: new Date(),
          schemaVersion: '2023-monash-v1',
          scoringVersion: '1.0.0',
          encryptedAnswers: encAnswers,
          result: {
            computedAt: new Date(),
            scoringVersion: '1.0.0',
            screeningCategory: 'routine_monitoring',
            riskCategory: 'Lower estimated risk',
            numericScore: 20,
            disclaimer: 'Educational only',
            encryptedResult: encResult,
          },
        },
      ],
      cycleLogs: [],
      recipeFavorites: [],
      auditLogs: [],
    });

    const exported = await service.exportUserData('user-1', {});
    expect(exported.account.email).toBe('maya@example.com');
    expect((exported.assessments[0].answers as any).weightKg).toBe(60);
    expect(auditMock.log).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user-1', action: 'data.exported' }),
    );
  });

  it('rejects account deletion when password is invalid', async () => {
    const passwordHash = await bcrypt.hash('CorrectPassword123', 4);
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      passwordHash,
      deletedAt: null,
      profile: null,
    });

    await expect(
      service.deleteAccount(
        'user-1',
        { password: 'WrongPassword', confirmation: 'DELETE MY ACCOUNT' },
        {},
      ),
    ).rejects.toThrow(UnauthorizedException);

    expect(prismaMock.user.delete).not.toHaveBeenCalled();
  });

  it('anonymizes audit logs, deletes user, and removes avatar on confirmed deletion', async () => {
    const passwordHash = await bcrypt.hash('CorrectPassword123', 4);
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      passwordHash,
      deletedAt: null,
      profile: { avatarKey: 'avatars/user-1/pic.png' },
    });

    const res = await service.deleteAccount(
      'user-1',
      { password: 'CorrectPassword123', confirmation: 'DELETE MY ACCOUNT' },
      {},
    );

    expect(res.deleted).toBe(true);
    expect(prismaMock.auditLog.updateMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      data: {
        userId: null,
        ipAddress: null,
        userAgent: null,
        metadata: { anonymized: true },
      },
    });
    expect(prismaMock.user.delete).toHaveBeenCalledWith({
      where: { id: 'user-1' },
    });
    expect(storageMock.deleteObject).toHaveBeenCalledWith(
      'avatars/user-1/pic.png',
    );
  });
});
