import { z } from 'zod';

// เขียนกฎอีเมลให้ตรงกับ POST /auth/register และ /auth/login ใน repo api แต่ให้
// API เป็น source of truth
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'กรุณากรอกอีเมล')
  .pipe(z.email('รูปแบบอีเมลไม่ถูกต้อง').max(254, 'อีเมลต้องไม่เกิน 254 ตัวอักษร'));
