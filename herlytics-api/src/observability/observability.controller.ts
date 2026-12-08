import {
  Controller,
  Get,
  Header,
  HttpStatus,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SkipThrottle } from '@nestjs/throttler';
import { Response } from 'express';
import Redis from 'ioredis';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { MetricsService } from './metrics.service';

@Controller()
export class ObservabilityController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly metricsService: MetricsService,
  ) {}

  @Public()
  @SkipThrottle()
  @Get('health')
  async getHealth(@Res({ passthrough: true }) res: Response) {
    let dbStatus: 'up' | 'down' | 'skipped' = 'skipped';
    if (process.env.SKIP_DB_CONNECT !== 'true') {
      try {
        await this.prisma.$queryRaw`SELECT 1`;
        dbStatus = 'up';
      } catch {
        dbStatus = 'down';
      }
    }

    let redisStatus: 'up' | 'degraded' | 'skipped' = 'skipped';
    const redisUrl = this.configService.get<string>('REDIS_URL');
    if (redisUrl && process.env.SKIP_DB_CONNECT !== 'true') {
      const client = new Redis(redisUrl, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        connectTimeout: 1500,
      });
      try {
        await client.connect();
        const pong = await client.ping();
        redisStatus = pong === 'PONG' ? 'up' : 'degraded';
      } catch {
        redisStatus = 'degraded';
      } finally {
        await client.quit().catch(() => undefined);
      }
    }

    const healthy = dbStatus !== 'down';
    if (!healthy) {
      res.status(HttpStatus.SERVICE_UNAVAILABLE);
    }

    return {
      status: healthy ? (redisStatus === 'degraded' ? 'degraded' : 'ok') : 'down',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      checks: {
        database: dbStatus,
        redis: redisStatus,
      },
    };
  }

  @Roles('ADMIN')
  @SkipThrottle()
  @Get('metrics')
  @Header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8')
  getMetrics(): string {
    return this.metricsService.toPrometheusText();
  }
}
