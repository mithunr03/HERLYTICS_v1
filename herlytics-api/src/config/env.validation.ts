import { plainToInstance } from 'class-transformer';
import {
  IsBooleanString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

export enum Environment {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

export enum LogLevel {
  Fatal = 'fatal',
  Error = 'error',
  Warn = 'warn',
  Info = 'info',
  Debug = 'debug',
  Trace = 'trace',
}

export class EnvironmentVariables {
  @IsEnum(Environment)
  @IsOptional()
  NODE_ENV: Environment = Environment.Development;

  @IsInt()
  @Min(1)
  @Max(65535)
  @IsOptional()
  PORT: number = 3001;

  @IsString()
  DATABASE_URL!: string;

  @IsString()
  REDIS_URL!: string;

  @IsString()
  @IsOptional()
  FRONTEND_URL: string = 'http://localhost:5173';

  @IsEnum(LogLevel)
  @IsOptional()
  LOG_LEVEL: LogLevel = LogLevel.Info;

  @IsString()
  @MinLength(32)
  JWT_SECRET!: string;

  @IsString()
  @MinLength(32)
  JWT_REFRESH_SECRET!: string;

  @IsString()
  @IsOptional()
  JWT_ACCESS_TTL: string = '15m';

  @IsInt()
  @Min(1)
  @Max(30)
  @IsOptional()
  JWT_REFRESH_TTL_DAYS: number = 7;

  @IsBooleanString()
  @IsOptional()
  COOKIE_SECURE: string = 'true';

  @IsString()
  @Matches(/^[0-9a-fA-F]{64}$/, {
    message: 'PHI_ENCRYPTION_KEY must be a 64-character hex string (32 bytes).',
  })
  PHI_ENCRYPTION_KEY!: string;

  // Email Provider (Resend)
  @IsOptional()
  @IsString()
  RESEND_API_KEY?: string;

  @IsOptional()
  @IsString()
  EMAIL_FROM: string = 'HerLytics <no-reply@herlytics.app>';

  // S3-Compatible Private Object Storage
  @IsOptional()
  @IsString()
  S3_BUCKET?: string;

  @IsOptional()
  @IsString()
  S3_REGION: string = 'us-east-1';

  @IsOptional()
  @IsString()
  S3_ENDPOINT?: string;

  @IsOptional()
  @IsString()
  AWS_ACCESS_KEY_ID?: string;

  @IsOptional()
  @IsString()
  AWS_SECRET_ACCESS_KEY?: string;

  // Error Tracking (Sentry)
  @IsOptional()
  @IsString()
  SENTRY_DSN?: string;
}

export function validateEnv(config: Record<string, unknown>) {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    const formatted = errors
      .map((err) => Object.values(err.constraints ?? {}).join(', '))
      .filter(Boolean)
      .join('; ');
    throw new Error(`Environment validation failed: ${formatted}`);
  }

  if (validatedConfig.NODE_ENV === Environment.Production) {
    if (validatedConfig.COOKIE_SECURE === 'false') {
      throw new Error(
        'Environment validation failed: COOKIE_SECURE must be true in production.',
      );
    }

    const hasTlsParam =
      /sslmode=(require|verify-ca|verify-full)/i.test(
        validatedConfig.DATABASE_URL,
      );
    if (!hasTlsParam) {
      throw new Error(
        'Environment validation failed: DATABASE_URL must enforce PostgreSQL TLS (sslmode=require, verify-ca, or verify-full) in production.',
      );
    }
  }

  return validatedConfig;
}
