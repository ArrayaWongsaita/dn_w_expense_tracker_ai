import { z } from 'zod';

// เขียนให้ตรงกับกฎ :id ของ DELETE /transactions/:id ใน repo api
export const transactionIdSchema = z.object({
  id: z.uuid('ไม่พบรายการนี้'),
});

export type TransactionIdInput = z.input<typeof transactionIdSchema>;
