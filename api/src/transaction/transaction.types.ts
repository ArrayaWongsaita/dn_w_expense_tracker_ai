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

// A partial write: a missing field is left as it is, and note: null clears it.
export interface UpdateTransactionData {
  type?: TransactionType;
  amount?: Prisma.Decimal;
  category?: string;
  note?: string | null;
  transactionDate?: Date;
}

// The client sends calendar days; from and to are both included.
export interface TransactionSearchFilter {
  from?: string;
  to?: string;
  type?: TransactionType;
  category?: string;
  limit?: number;
}

// The same search as the repository needs it: days become instants.
export interface TransactionSearch {
  from?: Date;
  to?: Date;
  type?: TransactionType;
  category?: string;
  limit: number;
}

// Totals per type and category, still in Decimal so the service rounds once.
export interface TransactionGroupTotals {
  type: TransactionType;
  category: string;
  total: Prisma.Decimal;
}

export interface TransactionTotals {
  totalIncome: Prisma.Decimal;
  totalExpense: Prisma.Decimal;
  byCategory: TransactionGroupTotals[];
}

// The report the chat tools read: plain numbers, ready for JSON.
export interface TransactionReport {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  byCategory: { type: TransactionType; category: string; total: number }[];
}
