import { z } from 'zod';

// Mirrors the :id rule of DELETE /transactions/:id in the api repo.
export const transactionIdSchema = z.object({
  id: z.uuid('ไม่พบรายการนี้'),
});

export type TransactionIdInput = z.input<typeof transactionIdSchema>;
