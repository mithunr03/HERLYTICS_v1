import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';

const ALLOWED_AVATAR_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB
const PRESIGN_TTL_SECONDS = 300; // 5 minutes

@Injectable()
export class StorageService {
  private readonly s3Client: S3Client | null;
  private readonly bucket: string | undefined;

  constructor(private readonly configService: ConfigService) {
    this.bucket = this.configService.get<string>('S3_BUCKET');
    const accessKeyId = this.configService.get<string>('AWS_ACCESS_KEY_ID');
    const secretAccessKey = this.configService.get<string>(
      'AWS_SECRET_ACCESS_KEY',
    );
    const region = this.configService.get<string>('S3_REGION', 'us-east-1');
    const endpoint = this.configService.get<string>('S3_ENDPOINT');

    if (
      this.bucket &&
      accessKeyId &&
      secretAccessKey &&
      !accessKeyId.startsWith('replace_with')
    ) {
      this.s3Client = new S3Client({
        region,
        ...(endpoint ? { endpoint, forcePathStyle: true } : {}),
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
      });
    } else {
      this.s3Client = null;
    }
  }

  isConfigured(): boolean {
    return this.s3Client !== null && Boolean(this.bucket);
  }

  async createPresignedAvatarUpload(
    userId: string,
    contentType: string,
    sizeBytes: number,
  ) {
    const ext = ALLOWED_AVATAR_MIME[contentType];
    if (!ext) {
      throw new BadRequestException(
        'Unsupported image type. Allowed: image/jpeg, image/png, image/webp.',
      );
    }

    if (sizeBytes <= 0 || sizeBytes > MAX_AVATAR_BYTES) {
      throw new BadRequestException(
        `Avatar size must be between 1 byte and ${MAX_AVATAR_BYTES} bytes (5 MB).`,
      );
    }

    if (!this.s3Client || !this.bucket) {
      throw new ServiceUnavailableException(
        'Object storage is not configured on this server.',
      );
    }

    const objectKey = `avatars/${userId}/${randomUUID()}.${ext}`;
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: objectKey,
      ContentType: contentType,
      ContentLength: sizeBytes,
    });

    const uploadUrl = await getSignedUrl(this.s3Client, command, {
      expiresIn: PRESIGN_TTL_SECONDS,
    });

    return {
      uploadUrl,
      objectKey,
      expiresInSeconds: PRESIGN_TTL_SECONDS,
    };
  }

  async createPresignedAvatarDownload(objectKey: string): Promise<string | null> {
    if (!this.s3Client || !this.bucket || !objectKey) {
      return null;
    }

    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: objectKey,
    });

    return getSignedUrl(this.s3Client, command, {
      expiresIn: PRESIGN_TTL_SECONDS,
    });
  }

  async deleteObject(objectKey: string): Promise<void> {
    if (!this.s3Client || !this.bucket || !objectKey) {
      return;
    }

    await this.s3Client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: objectKey,
      }),
    );
  }
}
