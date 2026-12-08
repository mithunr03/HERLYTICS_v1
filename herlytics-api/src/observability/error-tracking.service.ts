import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as Sentry from '@sentry/node';

export function scrubSentryEvent<T extends Sentry.ErrorEvent>(event: T): T {
  if (event.request) {
    delete event.request.data;
    delete event.request.cookies;
    if (event.request.headers) {
      delete event.request.headers.authorization;
      delete event.request.headers.cookie;
    }
  }
  if (event.user) {
    delete event.user.email;
    delete event.user.ip_address;
    delete event.user.username;
  }
  return event;
}

@Injectable()
export class ErrorTrackingService implements OnModuleInit {
  private readonly logger = new Logger(ErrorTrackingService.name);
  private enabled = false;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit(): void {
    const dsn = this.configService.get<string>('SENTRY_DSN');
    if (!dsn || dsn.startsWith('replace_with')) {
      this.logger.log('Sentry error tracking disabled (SENTRY_DSN not set).');
      return;
    }

    Sentry.init({
      dsn,
      environment: this.configService.get<string>('NODE_ENV', 'development'),
      tracesSampleRate: 0.1,
      beforeSend: (event) => scrubSentryEvent(event),
    });

    this.enabled = true;
    this.logger.log('Sentry error tracking initialized (PII scrubbed).');
  }

  captureException(error: unknown, context?: { path?: string; method?: string }) {
    if (!this.enabled) {
      return;
    }

    Sentry.withScope((scope) => {
      if (context?.path) scope.setTag('http.path', context.path);
      if (context?.method) scope.setTag('http.method', context.method);
      Sentry.captureException(error);
    });
  }
}
