import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ErrorTrackingService } from './error-tracking.service';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly errorTracking: ErrorTrackingService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const isHttp = exception instanceof HttpException;
    const status = isHttp
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    if (status >= 500) {
      this.logger.error(
        `Unhandled error on ${request.method} ${request.url}: ${
          exception instanceof Error ? exception.message : 'Unknown error'
        }`,
      );
      this.errorTracking.captureException(exception, {
        path: request.url,
        method: request.method,
      });
    }

    if (isHttp) {
      const resBody = exception.getResponse();
      return response.status(status).json(
        typeof resBody === 'string'
          ? { statusCode: status, message: resBody }
          : resBody,
      );
    }

    return response.status(status).json({
      statusCode: status,
      message: 'Internal server error',
    });
  }
}
