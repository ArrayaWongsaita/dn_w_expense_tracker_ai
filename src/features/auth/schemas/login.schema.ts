import { z } from 'zod';
import { emailSchema } from './email.schema';

// Mirrors POST /auth/login in the api repo. The password is only required to
// be non-empty, like the API: login must not re-check the register rules.
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'กรุณากรอกรหัสผ่าน'),
});

export type LoginFormInput = z.input<typeof loginSchema>;
export type LoginFormValues = z.output<typeof loginSchema>;
