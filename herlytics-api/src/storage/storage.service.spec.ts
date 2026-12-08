import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StorageService } from './storage.service';

describe('StorageService', () => {
  it('rejects unsupported MIME types and oversized avatars', async () => {
    const config = {
      get: jest.fn((key: string, def?: any) => def),
    } as unknown as ConfigService;

    const service = new StorageService(config);

    await expect(
      service.createPresignedAvatarUpload('user-1', 'image/gif', 1024),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.createPresignedAvatarUpload('user-1', 'image/png', 10 * 1024 * 1024),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws ServiceUnavailableException when S3 is not configured', async () => {
    const config = {
      get: jest.fn((key: string, def?: any) => def),
    } as unknown as ConfigService;

    const service = new StorageService(config);

    await expect(
      service.createPresignedAvatarUpload('user-1', 'image/png', 2048),
    ).rejects.toThrow(ServiceUnavailableException);
  });
});
