import { z } from 'zod';

// ตรวจก่อน query เพราะคอลัมน์เป็น Postgres uuid: สตริงอื่นทำให้ Prisma
// throw ซึ่งจะกลายเป็น 500
export const transactionIdParamsSchema = z.object({
  id: z.uuid('Transaction id must be a valid UUID'),
});

export type TransactionIdParamsDto = z.infer<typeof transactionIdParamsSchema>;
