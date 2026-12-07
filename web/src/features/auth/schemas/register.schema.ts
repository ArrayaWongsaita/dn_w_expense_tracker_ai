import { z } from 'zod';
import { emailSchema } from './email.schema';

// เขียนกฎให้ตรงกับ POST /auth/register ใน repo api แต่ให้ API เป็น source of truth
const passwordFields = z.object({
  password: z
    .string()
    .min(1, { message: 'กรุณากรอกรหัสผ่าน', abort: true })
    .min(8, 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร')
    .max(128, 'รหัสผ่านต้องไม่เกิน 128 ตัวอักษร')
    .regex(/^[A-Za-z0-9@_!]+$/, 'ใช้ได้เฉพาะ A-Z a-z 0-9 และ @ _ !'),
  confirmPassword: z.string().min(1, 'กรุณายืนยันรหัสผ่าน'),
});

export const registerSchema = z
  .object({
    email: emailSchema,
    ...passwordFields.shape,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'รหัสผ่านไม่ตรงกัน',
    path: ['confirmPassword'],
    // เทียบให้ทันทีที่ช่องรหัสผ่านทั้งสองช่องใช้ได้แล้ว แม้อีเมลจะยังไม่ผ่าน
    // เพราะปกติ Zod จะข้ามการเช็คไปจนกว่าทุก field จะผ่าน
    when: (payload) => passwordFields.safeParse(payload.value).success,
  });

export type RegisterFormInput = z.input<typeof registerSchema>;
export type RegisterFormValues = z.output<typeof registerSchema>;
