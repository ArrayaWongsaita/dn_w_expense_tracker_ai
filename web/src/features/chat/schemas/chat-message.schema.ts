import { z } from 'zod';

export const CHAT_MAX_LENGTH = 2000;

export const chatMessageSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'กรุณาพิมพ์ข้อความ')
    .max(CHAT_MAX_LENGTH, `ข้อความต้องไม่เกิน ${CHAT_MAX_LENGTH} ตัวอักษร`),
});

export type ChatMessageFormValues = z.infer<typeof chatMessageSchema>;
