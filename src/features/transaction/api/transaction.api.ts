import 'server-only';

import { api, type ApiSuccess } from '@/lib/api';
import type {
  CreateTransactionInput,
  Transaction,
  TransactionList,
} from '../types';

// Every function throws ApiError on failure, UNAUTHENTICATED included.

// The signed-in user's transactions, newest first, with their totals.
export async function getTransactions(): Promise<TransactionList> {
  const res = await api.get<ApiSuccess<TransactionList>>('/transactions');

  return res.data.data;
}

// Also throws VALIDATION_ERROR.
export async function createTransaction({
  type,
  amount,
  category,
  note,
  transactionDate,
}: CreateTransactionInput): Promise<Transaction> {
  // Pick the fields explicitly so nothing extra is sent. An empty note is left
  // out: the API stores that as null.
  const res = await api.post<ApiSuccess<Transaction>>('/transactions', {
    type,
    amount,
    category,
    ...(note ? { note } : {}),
    transactionDate,
  });

  return res.data.data;
}

// Also throws VALIDATION_ERROR, TRANSACTION_NOT_FOUND.
//
// The id is encoded so a value like "../auth/me" stays one path segment
// instead of reaching another API endpoint.
export async function deleteTransaction(id: string): Promise<void> {
  await api.delete(`/transactions/${encodeURIComponent(id)}`);
}
