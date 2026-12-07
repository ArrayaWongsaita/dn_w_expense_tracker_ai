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

// คัดลอกทีละฟิลด์ตามชื่อ ฟิลด์ที่เพิ่มใน Transaction ภายหลังจึงไม่ถูกส่งออก
// จนกว่าจะเพิ่มที่นี่; userId และ updatedAt ไม่มีวันออกจาก API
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
