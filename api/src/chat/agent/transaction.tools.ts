import { tool } from 'langchain';
import { z } from 'zod';
import type { TransactionService } from '../../transaction/transaction.service.js';
import type { Transaction } from '../../transaction/transaction.types.js';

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
  // พาร์ท 4 ข้อ 1
  const listTransactions = tool(
    async () => {
      const { items, summary } = await transactionService.list(userId);
      return JSON.stringify({ summary, items: items.map(toToolData) });
    },
    {
      name: 'list_transactions',
      description: 'ดูรายการรายรับรายจ่ายทั้งหมดของผู้ใช้ พร้อมยอดรวม',
      schema: z.object({}),
    },
  );

  return [listTransactions];
}
