import { z } from 'zod';

export const createTransactionSchema = z.object(
  {
    type: z.enum(
      ['INCOME', 'EXPENSE'],
      'Type is required and must be INCOME or EXPENSE',
    ),
    amount: z
      .number('Amount is required and must be a number')
      .positive('Amount must be greater than 0')
      .max(9_999_999_999.99, 'Amount must be at most 9999999999.99')
      .multipleOf(0.01, 'Amount must have at most 2 decimal places'),
    category: z
      .string('Category is required and must be a string')
      .trim()
      .min(1, 'Category must be at least 1 character')
      .max(50, 'Category must be at most 50 characters'),
    note: z
      .string('Note must be a string or null')
      .trim()
      .max(200, 'Note must be at most 200 characters')
      .nullish()
      .transform((value) => value || null),
    transactionDate: z.iso
      .date('Transaction date must be a valid date in YYYY-MM-DD')
      .refine((date) => {
        const year = Number(date.slice(0, 4));
        return year >= 1900 && year <= 2999;
      }, 'Transaction date must be between 1900 and 2999'),
  },
  'Request body is required and must be an object',
);

export type CreateTransactionDto = z.infer<typeof createTransactionSchema>;
