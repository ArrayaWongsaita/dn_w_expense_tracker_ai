export type TransactionType = 'INCOME' | 'EXPENSE';

// A transaction as the API returns it. Dates and timestamps arrive as strings
// over JSON.
export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  note: string | null;
  // 'YYYY-MM-DD': a day, with no time and no time zone.
  transactionDate: string;
  createdAt: string;
}

// Totals of every transaction the user has, computed by the API with decimal
// arithmetic.
export interface TransactionSummary {
  totalIncome: number;
  totalExpense: number;
  balance: number;
}

export interface TransactionList {
  items: Transaction[];
  summary: TransactionSummary;
}

export interface CreateTransactionInput {
  type: TransactionType;
  amount: number;
  category: string;
  // Left out when the user typed nothing.
  note?: string;
  transactionDate: string;
}
