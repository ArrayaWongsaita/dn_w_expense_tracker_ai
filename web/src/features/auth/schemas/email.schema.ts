import { z } from 'zod';

// Mirrors the email rule of POST /auth/register and /auth/login in the api
// repo; the API stays the source of truth.
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'กรุณากรอกอีเมล')
  .pipe(z.email('รูปแบบอีเมลไม่ถูกต้อง').max(254, 'อีเมลต้องไม่เกิน 254 ตัวอักษร'));
