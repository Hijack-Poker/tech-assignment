import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

/**
 * Renders all errors as the consistent envelope { error, message } (Constitution III).
 * Human-readable messages only; internal details are logged, never leaked.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let error = 'InternalServerError';
    let message = 'An unexpected error occurred';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      error = exception.name.replace(/Exception$/, '');
      if (typeof body === 'string') {
        message = body;
      } else if (body && typeof body === 'object') {
        const m = (body as Record<string, unknown>).message;
        message = Array.isArray(m) ? m.join('; ') : String(m ?? exception.message);
      }
    } else if (exception instanceof Error) {
      message = 'An unexpected error occurred';
      this.logger.error(`${req.method} ${req.url} -> ${exception.message}`, exception.stack);
    }

    if (status >= 500) {
      this.logger.error(`${req.method} ${req.url} -> ${status} ${message}`);
    }

    res.status(status).json({ error, message, timestamp: new Date().toISOString() });
  }
}
