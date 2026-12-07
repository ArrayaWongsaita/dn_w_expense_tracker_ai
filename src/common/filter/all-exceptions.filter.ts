import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { DomainError } from '../error/domain.error.js';
import { domainErrorStatus } from './domain-error-status.js';

interface ErrorBody {
  code: string;
  message: string;
  details?: unknown[];
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const status = this.toStatus(exception);

    if (status >= 500) {
      this.logger.error(exception);
    }

    // The response has already started, so its status and body can't change.
    if (res.headersSent) {
      res.end();
      return;
    }

    // RFC 6750: a 401 for a missing or bad bearer token names the scheme.
    if (
      exception instanceof DomainError &&
      exception.code === 'UNAUTHENTICATED'
    ) {
      res.setHeader('WWW-Authenticate', 'Bearer');
    }

    res.status(status).json({ error: this.toErrorBody(exception, status) });
  }

  private toStatus(exception: unknown): number {
    if (exception instanceof DomainError) {
      return domainErrorStatus[exception.code];
    }

    if (exception instanceof HttpException) {
      return exception.getStatus();
    }

    return HttpStatus.INTERNAL_SERVER_ERROR;
  }

  private toErrorBody(exception: unknown, status: number): ErrorBody {
    if (exception instanceof DomainError) {
      return { code: exception.code, message: exception.message };
    }

    if (!(exception instanceof HttpException)) {
      return {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Internal server error',
      };
    }

    if (this.isInvalidJson(exception)) {
      return {
        code: 'INVALID_JSON',
        message: 'Request body is not valid JSON',
      };
    }

    const response = exception.getResponse();
    const { code, details } = (
      typeof response === 'object' ? response : {}
    ) as Partial<ErrorBody>;

    return {
      // Without an explicit code, use the status name, e.g. 404 -> NOT_FOUND.
      code: code ?? HttpStatus[status] ?? 'HTTP_ERROR',
      message: exception.message,
      ...(details && { details }),
    };
  }

  // Nest keeps the body parser's original error as the exception's cause.
  private isInvalidJson(exception: HttpException): boolean {
    const cause = exception.cause as { type?: unknown } | undefined;
    return cause?.type === 'entity.parse.failed';
  }
}
