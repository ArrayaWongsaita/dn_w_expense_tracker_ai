import { z } from 'zod';

// Mirrors POST /transactions in the api repo; the API stays the source of
// truth.

const AMOUNT_MAX = 9_999_999_999.99;

// Digits, optionally grouped with commas in threes, at most 2 decimals. The
// input stays a string so what the user typed is what is checked: '1.005' is
// rejected, not rounded.
const AMOUNT_PATTERN = /^(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?$/;

export const amountSchema = z
  .string()
  .trim()
  .min(1, { message: 'กรุณากรอกจำนวนเงิน', abort: true })
  .regex(AMOUNT_PATTERN, 'กรอกจำนวนเงินเป็นตัวเลข เช่น 1,000.50')
  // The commas are thousands separators, not decimal ones.
  .transform((value) => Number(value.replaceAll(',', '')))
  // Checked after the conversion: only a number can be compared to 0.
  .pipe(
    z
      .number()
      .positive('จำนวนเงินต้องมากกว่า 0')
      .max(AMOUNT_MAX, 'จำนวนเงินต้องไม่เกิน 9,999,999,999.99'),
  );

// The API accepts days from 1900 to 2999 and rejects days that don't exist
// (e.g. 2026-02-30), which the date pattern alone can't tell.
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isRealDate(value: string): boolean {
  const [year, month, day] = value.split('-').map(Number);

  if (year < 1900 || year > 2999) {
    return false;
  }

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export const transactionDateSchema = z
  .string()
  .regex(DATE_PATTERN, 'กรุณาเลือกวันที่')
  .refine(isRealDate, 'วันที่ไม่ถูกต้อง');

export const createTransactionSchema = z.object({
  type: z.enum(['INCOME', 'EXPENSE'], 'กรุณาเลือกชนิดรายการ'),
  amount: amountSchema,
  category: z
    .string()
    .trim()
    .min(1, 'กรุณากรอกหมวดหมู่')
    .max(50, 'หมวดหมู่ต้องไม่เกิน 50 ตัวอักษร'),
  // Optional and trimmed, like the API. An empty note is not sent at all.
  note: z.string().trim().max(200, 'บันทึกต้องไม่เกิน 200 ตัวอักษร').default(''),
  transactionDate: transactionDateSchema,
});

export type CreateTransactionFormInput = z.input<
  typeof createTransactionSchema
>;
export type CreateTransactionFormValues = z.output<
  typeof createTransactionSchema
>;
