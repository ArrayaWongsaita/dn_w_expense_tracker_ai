import { z } from 'zod';
import { emailSchema } from './email.schema.js';

export const registerSchema = z.object(
  {
    email: emailSchema,
    password: z
      .string('Password is required and must be a string')
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must be at most 128 characters')
      .regex(
        /^[A-Za-z0-9@_!]+$/,
        'Password may only contain letters, numbers, and @ _ !',
      ),
  },
  'Request body is required and must be an object',
);

export type RegisterDto = z.infer<typeof registerSchema>;
