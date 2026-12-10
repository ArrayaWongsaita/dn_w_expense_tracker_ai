import { z } from 'zod';

// ขีดจำกัดความยาวข้อความ ปรับให้ตรงกับ backend ที่จะต่อภายหลัง
export const CHAT_MAX_LENGTH = 2000;

export const chatMessageSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'กรุณาพิมพ์ข้อความ')
    .max(CHAT_MAX_LENGTH, `ข้อความต้องไม่เกิน ${CHAT_MAX_LENGTH} ตัวอักษร`),
});

export type ChatMessageFormValues = z.infer<typeof chatMessageSchema>;
