import { z } from 'zod';

// เขียนให้ตรงกับ POST /transactions ใน repo api แต่ให้ API เป็น source of truth

const AMOUNT_MAX = 9_999_999_999.99;

// เป็นตัวเลข อาจคั่นหลักพันด้วย comma ทีละสามหลัก และมีทศนิยมไม่เกิน 2 ตำแหน่ง
// input ยังเป็น string สิ่งที่ผู้ใช้พิมพ์จึงเป็นสิ่งที่ถูกตรวจ: '1.005' ถูกปฏิเสธ
// ไม่ใช่ถูกปัดเศษ
const AMOUNT_PATTERN = /^(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?$/;

export const amountSchema = z
  .string()
  .trim()
  .min(1, { message: 'กรุณากรอกจำนวนเงิน', abort: true })
  .regex(AMOUNT_PATTERN, 'กรอกจำนวนเงินเป็นตัวเลข เช่น 1,000.50')
  // comma พวกนี้เป็นตัวคั่นหลักพัน ไม่ใช่จุดทศนิยม
  .transform((value) => Number(value.replaceAll(',', '')))
  // ตรวจหลังแปลงค่าแล้ว เพราะเทียบกับ 0 ได้เฉพาะตัวเลข
  .pipe(
    z
      .number()
      .positive('จำนวนเงินต้องมากกว่า 0')
      .max(AMOUNT_MAX, 'จำนวนเงินต้องไม่เกิน 9,999,999,999.99'),
  );

// API รับวันตั้งแต่ 1900 ถึง 2999 และปฏิเสธวันที่ไม่มีอยู่จริง (เช่น 2026-02-30)
// ซึ่งดูจาก pattern ของวันที่อย่างเดียวไม่รู้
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
  // เป็นตัวเลือกและ trim ให้เหมือน API บันทึกที่ว่างจะไม่ถูกส่งไปเลย
  note: z.string().trim().max(200, 'บันทึกต้องไม่เกิน 200 ตัวอักษร').default(''),
  transactionDate: transactionDateSchema,
});

export type CreateTransactionFormInput = z.input<
  typeof createTransactionSchema
>;
export type CreateTransactionFormValues = z.output<
  typeof createTransactionSchema
>;
