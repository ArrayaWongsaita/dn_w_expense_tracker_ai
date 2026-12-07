import { z } from 'zod';
import { emailSchema } from './email.schema.js';

export const loginSchema = z.object(
  {
    email: emailSchema,
    password: z
      .string('Password is required and must be a string')
      .min(1, 'Password must not be empty'),
  },
  'Request body is required and must be an object',
);

export type LoginDto = z.infer<typeof loginSchema>;
