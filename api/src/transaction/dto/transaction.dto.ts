import type { TransactionType } from '../../persistence/generated/prisma/enums.js';
import type { Transaction } from '../transaction.types.js';

export interface TransactionDto {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  note: string | null;
  transactionDate: string;
  createdAt: Date;
}

// Copies each field by name, so a field added to Transaction later stays out
// until it is added here; userId and updatedAt never leave the API.
export function toTransactionDto(transaction: Transaction): TransactionDto {
  return {
    id: transaction.id,
    type: transaction.type,
    amount: transaction.amount.toNumber(),
    category: transaction.category,
    note: transaction.note,
    transactionDate: transaction.transactionDate.toISOString().slice(0, 10),
    createdAt: transaction.createdAt,
  };
}
