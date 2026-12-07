import { DomainError } from '../common/error/domain.error.js';

export class InvalidCredentialsError extends DomainError {
  readonly code = 'INVALID_CREDENTIALS';

  constructor(options?: ErrorOptions) {
    super('Invalid email or password', options);
  }
}

// One code for every way authentication can fail (no token, bad or expired
// token, user gone): the client does the same thing in each case. The message
// differs only to help debugging.
export class UnauthenticatedError extends DomainError {
  readonly code = 'UNAUTHENTICATED';
}
