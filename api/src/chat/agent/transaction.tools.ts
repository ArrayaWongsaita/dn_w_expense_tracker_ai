import { tool } from 'langchain';
import { z } from 'zod';
import type { TransactionService } from '../../transaction/transaction.service.js';
import type { Transaction } from '../../transaction/transaction.types.js';

// พาร์ท 5 ข้อ 1
const transactionFields = {
  type: z
    .enum(['INCOME', 'EXPENSE'])
    .describe('INCOME = รายรับ, EXPENSE = รายจ่าย'),
  amount: z.number().positive().describe('จำนวนเงิน (บาท)'),
  category: z.string().min(1).max(50).describe('หมวดหมู่ เช่น อาหาร, เดินทาง'),
  note: z.string().max(200).nullable().describe('บันทึกเพิ่มเติม หรือ null'),
  transactionDate: z.iso.date().describe('วันที่ รูปแบบ YYYY-MM-DD'),
};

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

  // พาร์ท 5 ข้อ 2
  const createTransaction = tool(
    async (input) => {
      const created = await transactionService.create(userId, input);
      return `บันทึกแล้ว: ${JSON.stringify(toToolData(created))}`;
    },
    {
      name: 'create_transaction',
      description: 'เพิ่มรายการรายรับหรือรายจ่ายใหม่',
      schema: z.object(transactionFields),
    },
  );

  return [listTransactions, createTransaction];
}
