import { DomainError } from '../common/error/domain.error.js';

export class EmailAlreadyExistsError extends DomainError {
  readonly code = 'EMAIL_ALREADY_EXISTS';

  constructor(options?: ErrorOptions) {
    super('Email already exists', options);
  }
}
