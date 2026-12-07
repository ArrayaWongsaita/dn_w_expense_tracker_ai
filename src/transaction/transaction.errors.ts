import { DomainError } from '../common/error/domain.error.js';

export class TransactionNotFoundError extends DomainError {
  readonly code = 'TRANSACTION_NOT_FOUND';

  constructor(options?: ErrorOptions) {
    super('Transaction not found', options);
  }
}
