import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { MetricsService } from './metrics.service';

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(private readonly metricsService: MetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const start = performance.now();
    const http = context.switchToHttp();
    const req = http.getRequest<{ method: string; route?: { path?: string }; url: string }>();
    const res = http.getResponse<{ statusCode: number }>();

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = performance.now() - start;
          const routePath = req.route?.path ?? req.url;
          this.metricsService.recordRequest(
            req.method,
            routePath,
            res.statusCode,
            duration,
          );
        },
        error: () => {
          const duration = performance.now() - start;
          const routePath = req.route?.path ?? req.url;
          this.metricsService.recordRequest(
            req.method,
            routePath,
            res.statusCode >= 400 ? res.statusCode : 500,
            duration,
          );
        },
      }),
    );
  }
}
