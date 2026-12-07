import { HttpStatus } from '@nestjs/common';
import type { DomainErrorCode } from '../error/domain.error.js';

export const domainErrorStatus: Record<DomainErrorCode, HttpStatus> = {
  EMAIL_ALREADY_EXISTS: HttpStatus.CONFLICT,
  INVALID_CREDENTIALS: HttpStatus.UNAUTHORIZED,
  TRANSACTION_NOT_FOUND: HttpStatus.NOT_FOUND,
  UNAUTHENTICATED: HttpStatus.UNAUTHORIZED,
};
