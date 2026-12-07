import { z } from 'zod';

export const chatDecideSchema = z.object(
  {
    approvalId: z
      .string('Approval id is required and must be a string')
      .min(1, 'Approval id must be at least 1 character'),
    // หนึ่ง decision ต่อหนึ่ง action ตามลำดับที่ action ถูกแสดง
    decisions: z
      .array(
        z.enum(
          ['approve', 'reject'],
          'Each decision must be approve or reject',
        ),
        'Decisions are required and must be an array',
      )
      .min(1, 'At least one decision is required'),
    today: z.iso.date('Today must be a valid date in YYYY-MM-DD'),
  },
  'Decision is required and must be an object',
);

export type ChatDecideDto = z.infer<typeof chatDecideSchema>;
