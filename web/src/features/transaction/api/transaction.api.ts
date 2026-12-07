import 'server-only';

import { api, type ApiSuccess } from '@/lib/api';
import type {
  CreateTransactionInput,
  Transaction,
  TransactionList,
} from '../types';

// ทุกฟังก์ชันโยน ApiError เมื่อล้มเหลว รวมถึง UNAUTHENTICATED ด้วย

// รายการทั้งหมดของผู้ใช้ที่ login อยู่ เรียงใหม่สุดขึ้นก่อน พร้อมยอดรวมของมัน
export async function getTransactions(): Promise<TransactionList> {
  const res = await api.get<ApiSuccess<TransactionList>>('/transactions');

  return res.data.data;
}

// โยน VALIDATION_ERROR ด้วย
export async function createTransaction({
  type,
  amount,
  category,
  note,
  transactionDate,
}: CreateTransactionInput): Promise<Transaction> {
  // เลือก field มาใส่เองให้ชัด ๆ เพื่อไม่ให้มีอะไรเกินถูกส่งไป บันทึกที่ว่างจะไม่
  // ส่งไปเลย เพราะ API เก็บกรณีนั้นเป็น null
  const res = await api.post<ApiSuccess<Transaction>>('/transactions', {
    type,
    amount,
    category,
    ...(note ? { note } : {}),
    transactionDate,
  });

  return res.data.data;
}

// โยน VALIDATION_ERROR และ TRANSACTION_NOT_FOUND ด้วย
//
// encode id ไว้ ค่าอย่าง "../auth/me" จึงยังเป็น path segment เดียว ไม่ไปโดน
// endpoint อื่นของ API
export async function deleteTransaction(id: string): Promise<void> {
  await api.delete(`/transactions/${encodeURIComponent(id)}`);
}
