import type { Prisma } from '../persistence/generated/prisma/client.js';
import type { TransactionType } from '../persistence/generated/prisma/enums.js';

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: Prisma.Decimal;
  category: string;
  note: string | null;
  transactionDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface TransactionSummary {
  totalIncome: number;
  totalExpense: number;
  balance: number;
}

export interface TransactionList {
  items: Transaction[];
  summary: TransactionSummary;
}

// What the service writes; the repository adds id, userId and the timestamps.
export interface CreateTransactionData {
  type: TransactionType;
  amount: Prisma.Decimal;
  category: string;
  note: string | null;
  transactionDate: Date;
}
