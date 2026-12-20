import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { AdminModule } from './admin/admin.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AssessmentModule } from './assessment/assessment.module';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { RolesGuard } from './auth/guards/roles.guard';
import { PhiEncryptionModule } from './common/crypto/phi-encryption.module';
import { RedisThrottlerStorage } from './common/throttler/redis-throttler.storage';
import { validateEnv } from './config/env.validation';
import { CycleModule } from './cycle/cycle.module';
import { EmailModule } from './email/email.module';
import { GdprModule } from './gdpr/gdpr.module';
import { NutritionModule } from './nutrition/nutrition.module';
import { AllExceptionsFilter } from './observability/all-exceptions.filter';
import { MetricsInterceptor } from './observability/metrics.interceptor';
import { ObservabilityModule } from './observability/observability.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProfileModule } from './profile/profile.module';
import { StorageModule } from './storage/storage.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
      envFilePath: ['.env.local', '.env'],
    }),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const isDev = config.get<string>('NODE_ENV') !== 'production';
        return {
          pinoHttp: {
            level: config.get<string>('LOG_LEVEL') ?? 'info',
            redact: {
              paths: [
                'req.headers.authorization',
                'req.headers.cookie',
                'res.headers["set-cookie"]',
                'req.body.password',
                'req.body.newPassword',
                'req.body.token',
                'req.body.refreshToken',
                'req.body.weightKg',
                'req.body.heightCm',
                'req.body.bloodGlucoseMetabolic',
                'req.body.medicalConditionsMedications',
                'req.body.medicalHistory',
                'req.body.metabolicHealth',
                'req.body.encryptedAnswers',
              ],
              censor: '[REDACTED]',
            },
            serializers: {
              req: (req: Record<string, unknown>) => ({
                id: req.id,
                method: req.method,
                url: req.url,
              }),
            },
            transport: isDev
              ? {
                  target: 'pino-pretty',
                  options: {
                    colorize: true,
                    singleLine: true,
                    translateTime: 'SYS:standard',
                  },
                }
              : undefined,
          },
        };
      },
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const isProd = config.get<string>('NODE_ENV') === 'production';
        return {
          throttlers: [
            {
              name: 'default',
              ttl: 60_000,
              limit: isProd ? 60 : 300,
            },
            {
              name: 'auth',
              ttl: 900_000,
              limit: isProd ? 10 : 60,
            },
            {
              name: 'assessment',
              ttl: 3_600_000,
              limit: isProd ? 5 : 30,
            },
          ],
          storage: new RedisThrottlerStorage(config.get<string>('REDIS_URL')),
        };
      },
    }),
    PrismaModule,
    PhiEncryptionModule,
    AuditModule,
    EmailModule,
    StorageModule,
    AuthModule,
    AssessmentModule,
    ProfileModule,
    CycleModule,
    NutritionModule,
    GdprModule,
    AdminModule,
    ObservabilityModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: MetricsInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class AppModule {}
