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

// สิ่งที่ service เขียน; repository เติม id, userId และ timestamp ให้
export interface CreateTransactionData {
  type: TransactionType;
  amount: Prisma.Decimal;
  category: string;
  note: string | null;
  transactionDate: Date;
}

// เขียนบางฟิลด์: ฟิลด์ที่ไม่มีจะคงเดิม และ note: null จะล้างค่า
export interface UpdateTransactionData {
  type?: TransactionType;
  amount?: Prisma.Decimal;
  category?: string;
  note?: string | null;
  transactionDate?: Date;
}

// client ส่งวันตามปฏิทิน; from และ to รวมวันนั้นด้วย
export interface TransactionSearchFilter {
  from?: string;
  to?: string;
  type?: TransactionType;
  category?: string;
  limit?: number;
}

// search แบบเดียวกับที่ repository ต้องการ: วันกลายเป็นจุดเวลา
export interface TransactionSearch {
  from?: Date;
  to?: Date;
  type?: TransactionType;
  category?: string;
  limit: number;
}

// ยอดรวมแยกตาม type และ category ยังเป็น Decimal เพื่อให้ service
// ปัดเศษครั้งเดียว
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

// รายงานที่ chat tool อ่าน: ตัวเลขธรรมดา พร้อมเป็น JSON
export interface TransactionReport {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  byCategory: { type: TransactionType; category: string; total: number }[];
}
