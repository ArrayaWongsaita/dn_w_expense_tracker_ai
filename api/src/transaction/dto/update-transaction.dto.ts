import { z } from 'zod';
import { createTransactionSchema } from './create-transaction.dto.js';

// ส่งมาเฉพาะฟิลด์ที่จะแก้ ฟิลด์ที่ไม่ส่งจะคงเดิม และ note: null จะล้างค่า
// กฎของแต่ละฟิลด์เหมือนตอนสร้างทุกประการ
export const updateTransactionSchema = createTransactionSchema
  .partial()
  .refine(
    (body) => Object.values(body).some((value) => value !== undefined),
    'At least one field is required',
  );

export type UpdateTransactionDto = z.infer<typeof updateTransactionSchema>;
