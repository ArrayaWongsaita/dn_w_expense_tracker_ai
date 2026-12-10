import type { TransactionService } from '../../transaction/transaction.service.js';
import type { Transaction } from '../../transaction/transaction.types.js';

// 👉 พาร์ท 5 ข้อ 1

export function toToolData(transaction: Transaction) {
  return {
    id: transaction.id,
    type: transaction.type,
    amount: transaction.amount.toNumber(),
    category: transaction.category,
    note: transaction.note,
    transactionDate: transaction.transactionDate.toISOString().slice(0, 10),
  };
}

export function createTransactionTools(
  transactionService: TransactionService,
  userId: string,
) {
  // 👉 พาร์ท 4 ข้อ 1, พาร์ท 5 ข้อ 2, พาร์ท 6 ข้อ 1, พาร์ท 6 ข้อ 2

  return [];
}
