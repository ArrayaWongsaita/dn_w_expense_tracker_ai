import { z } from 'zod';

// Checked before the query because the column is a Postgres uuid: any other
// string makes Prisma throw, which would surface as a 500.
export const transactionIdParamsSchema = z.object({
  id: z.uuid('Transaction id must be a valid UUID'),
});

export type TransactionIdParamsDto = z.infer<typeof transactionIdParamsSchema>;
