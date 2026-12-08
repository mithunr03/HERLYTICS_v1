import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let prismaMock: any;
  let jwtMock: any;
  let configMock: any;
  let auditMock: any;
  let emailMock: any;

  beforeEach(() => {
    prismaMock = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      refreshToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      emailVerificationToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      passwordResetToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      $transaction: jest.fn(async (cb: any) => cb(prismaMock)),
    };

    jwtMock = {
      sign: jest.fn().mockReturnValue('signed.jwt.token'),
    };

    configMock = {
      get: jest.fn((key: string, defaultVal?: any) => {
        if (key === 'JWT_REFRESH_TTL_DAYS') return 7;
        if (key === 'NODE_ENV') return 'test';
        return defaultVal;
      }),
    };

    auditMock = {
      log: jest.fn().mockResolvedValue(undefined),
    };

    emailMock = {
      sendVerificationEmail: jest.fn().mockResolvedValue(undefined),
      sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
    };

    service = new AuthService(
      prismaMock,
      jwtMock as JwtService,
      configMock as ConfigService,
      auditMock,
      emailMock,
    );
  });

  it('registers a new user, hashes password, stores verification token, and logs audit event', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockResolvedValue({
      id: 'user-1',
      email: 'test@example.com',
      role: 'USER',
      emailVerified: false,
      profile: { displayName: 'Test User' },
    });

    const res = await service.register(
      {
        email: 'Test@Example.com',
        password: 'StrongPassword123!',
        name: 'Test User',
      },
      { ipAddress: '127.0.0.1', userAgent: 'jest' },
    );

    expect(res.user.email).toBe('test@example.com');
    expect(res.devVerificationToken).toBeDefined();
    expect(prismaMock.emailVerificationToken.create).toHaveBeenCalledTimes(1);
    expect(auditMock.log).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user-1', action: 'auth.register' }),
    );
  });

  it('throws ConflictException when registering a duplicate email', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 'existing-id' });

    await expect(
      service.register(
        {
          email: 'dup@example.com',
          password: 'StrongPassword123!',
          name: 'Dup User',
        },
        {},
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('logs in valid user and logs auth.login', async () => {
    const passwordHash = await bcrypt.hash('ValidPass123!', 4);
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'test@example.com',
      passwordHash,
      role: 'USER',
      emailVerified: true,
      deletedAt: null,
      profile: { displayName: 'Test User' },
    });

    const res = await service.login(
      { email: 'test@example.com', password: 'ValidPass123!' },
      { ipAddress: '127.0.0.1' },
    );

    expect(res.accessToken).toBe('signed.jwt.token');
    expect(res.refreshToken).toBeDefined();
    expect(prismaMock.refreshToken.create).toHaveBeenCalledTimes(1);
    expect(auditMock.log).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user-1', action: 'auth.login' }),
    );
  });

  it('logs auth.login_failed and throws UnauthorizedException on wrong password', async () => {
    const passwordHash = await bcrypt.hash('ValidPass123!', 4);
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'test@example.com',
      passwordHash,
      role: 'USER',
      deletedAt: null,
    });

    await expect(
      service.login({ email: 'test@example.com', password: 'WrongPassword' }, {}),
    ).rejects.toThrow(UnauthorizedException);

    expect(auditMock.log).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user-1', action: 'auth.login_failed' }),
    );
  });

  it('rotates a valid refresh token', async () => {
    prismaMock.refreshToken.findUnique.mockResolvedValue({
      id: 'rt-1',
      userId: 'user-1',
      familyId: 'fam-1',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      user: { id: 'user-1', email: 'test@example.com', role: 'USER', deletedAt: null },
    });

    const res = await service.refresh('raw-refresh-token', {});

    expect(res.accessToken).toBe('signed.jwt.token');
    expect(res.refreshToken).toBeDefined();
    expect(prismaMock.refreshToken.create).toHaveBeenCalledTimes(1);
    expect(prismaMock.refreshToken.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'rt-1' } }),
    );
    expect(auditMock.log).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user-1', action: 'auth.refresh' }),
    );
  });

  it('revokes entire token family on refresh token reuse', async () => {
    prismaMock.refreshToken.findUnique.mockResolvedValue({
      id: 'rt-1',
      userId: 'user-1',
      familyId: 'fam-1',
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
      user: { id: 'user-1', email: 'test@example.com', role: 'USER', deletedAt: null },
    });

    await expect(service.refresh('reused-token', {})).rejects.toThrow(
      UnauthorizedException,
    );

    expect(prismaMock.refreshToken.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { familyId: 'fam-1', revokedAt: null },
      }),
    );
    expect(auditMock.log).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-1',
        action: 'auth.refresh_reuse_detected',
      }),
    );
  });
});
