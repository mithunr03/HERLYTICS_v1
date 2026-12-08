import { Global, Module } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';
import { ErrorTrackingService } from './error-tracking.service';
import { MetricsInterceptor } from './metrics.interceptor';
import { MetricsService } from './metrics.service';
import { ObservabilityController } from './observability.controller';

@Global()
@Module({
  controllers: [ObservabilityController],
  providers: [
    ErrorTrackingService,
    MetricsService,
    MetricsInterceptor,
    AllExceptionsFilter,
  ],
  exports: [
    ErrorTrackingService,
    MetricsService,
    MetricsInterceptor,
    AllExceptionsFilter,
  ],
})
export class ObservabilityModule {}
