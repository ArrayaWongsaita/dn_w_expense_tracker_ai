'use server';

import { z } from 'zod';
import { ApiError, toFieldErrors } from '@/lib/api';
import { createTransaction } from '../api/transaction.api';
import {
  createTransactionSchema,
  type CreateTransactionFormInput,
} from '../schemas/create-transaction.schema';
import { toTransactionActionFailure } from './transaction-action-result';

type CreateTransactionFieldErrors = Partial<
  Record<keyof CreateTransactionFormInput, string>
>;

export type CreateTransactionActionResult =
  | { ok: true }
  | {
      ok: false;
      fieldErrors: CreateTransactionFieldErrors;
      // error ที่ไม่ได้เป็นของ field ไหนเลย แสดงเหนือฟอร์ม
      formError?: string;
    };

// ฟอร์มถูกส่งมาเป็นค่าดิบ ๆ (จำนวนเงินยังเป็น string) ที่นี่จึง parse ด้วย schema
// ตัวเดียวกับที่ฟอร์มใช้ รวมถึงการแปลงจำนวนเงินด้วย
const FIELDS = [
  'type',
  'amount',
  'category',
  'note',
  'transactionDate',
] as const;

// Server Action คือ endpoint สาธารณะ ใครก็เรียกได้โดยไม่ผ่านฟอร์ม input จึงไม่
// ไว้ใจได้ และต้อง validate ซ้ำที่นี่
export async function createTransactionAction(
  input: unknown,
): Promise<CreateTransactionActionResult> {
  const parsed = createTransactionSchema.safeParse(input);

  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);

    return {
      ok: false,
      fieldErrors: {
        type: fieldErrors.type?.[0],
        amount: fieldErrors.amount?.[0],
        category: fieldErrors.category?.[0],
        note: fieldErrors.note?.[0],
        transactionDate: fieldErrors.transactionDate?.[0],
      },
    };
  }

  // ห้าม throw จากตรงนี้เด็ดขาด ไม่อย่างนั้นฝั่ง client จะได้ error กว้าง ๆ
  // แทนผลลัพธ์ที่เอาไปแสดงได้
  try {
    await createTransaction(parsed.data);
  } catch (error) {
    return toFailure(error);
  }

  return { ok: true };
}

async function toFailure(
  error: unknown,
): Promise<CreateTransactionActionResult> {
  // schema ของฟอร์มผ่านมาแล้ว API จึงจะเห็นต่างเรื่อง field ได้ก็เฉพาะตอนที่กฎ
  // ของมันเข้มกว่าของเรา
  if (error instanceof ApiError && error.code === 'VALIDATION_ERROR') {
    const fieldErrors = toFieldErrors(error, FIELDS);

    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, fieldErrors };
    }
  }

  return {
    ok: false,
    fieldErrors: {},
    formError: await toTransactionActionFailure(
      error,
      'createTransactionAction',
    ),
  };
}
