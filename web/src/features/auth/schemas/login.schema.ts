import { z } from 'zod';
import { emailSchema } from './email.schema';

// เขียนให้ตรงกับ POST /auth/login ใน repo api รหัสผ่านแค่ต้องไม่ว่างเหมือนฝั่ง
// API เพราะตอน login ห้ามตรวจกฎของตอนสมัครซ้ำ
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'กรุณากรอกรหัสผ่าน'),
});

export type LoginFormInput = z.input<typeof loginSchema>;
export type LoginFormValues = z.output<typeof loginSchema>;
