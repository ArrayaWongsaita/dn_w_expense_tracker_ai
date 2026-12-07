import { z } from 'zod';

export const chatSendSchema = z.object(
  {
    // Trimmed before the length checks: spaces alone are not a message.
    text: z
      .string('Text is required and must be a string')
      .trim()
      .min(1, 'Text must be at least 1 character')
      .max(2000, 'Text must be at most 2000 characters'),
    // The browser's local day, so the agent can date things the user leaves
    // undated.
    today: z.iso.date('Today must be a valid date in YYYY-MM-DD'),
  },
  'Message is required and must be an object',
);

export type ChatSendDto = z.infer<typeof chatSendSchema>;
