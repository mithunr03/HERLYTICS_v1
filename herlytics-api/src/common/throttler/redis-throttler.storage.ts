import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ThrottlerStorage } from '@nestjs/throttler';
import { ThrottlerStorageRecord } from '@nestjs/throttler/dist/throttler-storage-record.interface';
import Redis from 'ioredis';

@Injectable()
export class RedisThrottlerStorage
  implements ThrottlerStorage, OnModuleDestroy
{
  private readonly logger = new Logger(RedisThrottlerStorage.name);
  private readonly redis: Redis | null = null;
  private readonly fallbackStore = new Map<
    string,
    { totalHits: number; expiresAt: number }
  >();

  constructor(redisUrl?: string) {
    if (redisUrl && process.env.SKIP_DB_CONNECT !== 'true') {
      this.redis = new Redis(redisUrl, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        enableOfflineQueue: false,
      });

      this.redis.on('error', (err) => {
        this.logger.warn(`Redis throttler fallback active: ${err.message}`);
      });
    }
  }

  async increment(
    key: string,
    ttl: number,
  ): Promise<ThrottlerStorageRecord> {
    if (this.redis) {
      try {
        if (this.redis.status === 'wait') {
          await this.redis.connect();
        }
        const redisKey = `throttle:${key}`;
        const totalHits = await this.redis.incr(redisKey);
        if (totalHits === 1) {
          await this.redis.pexpire(redisKey, ttl);
        }
        const pttl = await this.redis.pttl(redisKey);
        return {
          totalHits,
          timeToExpire: Math.max(0, Math.ceil((pttl > 0 ? pttl : ttl) / 1000)),
        };
      } catch {
        // Fall through to in-memory store if Redis is unreachable in dev
      }
    }

    const now = Date.now();
    const existing = this.fallbackStore.get(key);
    if (!existing || existing.expiresAt <= now) {
      this.fallbackStore.set(key, { totalHits: 1, expiresAt: now + ttl });
      return { totalHits: 1, timeToExpire: Math.ceil(ttl / 1000) };
    }

    existing.totalHits += 1;
    return {
      totalHits: existing.totalHits,
      timeToExpire: Math.max(0, Math.ceil((existing.expiresAt - now) / 1000)),
    };
  }

  async onModuleDestroy(): Promise<void> {
    if (this.redis) {
      await this.redis.quit().catch(() => undefined);
    }
  }
}
