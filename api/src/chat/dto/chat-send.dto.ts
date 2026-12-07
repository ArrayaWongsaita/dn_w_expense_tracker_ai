import { z } from 'zod';

export const chatSendSchema = z.object(
  {
    // trim ก่อนตรวจความยาว: มีแต่ช่องว่างไม่นับเป็นข้อความ
    text: z
      .string('Text is required and must be a string')
      .trim()
      .min(1, 'Text must be at least 1 character')
      .max(2000, 'Text must be at most 2000 characters'),
    // วันตามเวลาท้องถิ่นของเบราว์เซอร์ agent จึงลงวันที่ให้สิ่งที่ผู้ใช้
    // ไม่ได้ระบุวันที่ได้
    today: z.iso.date('Today must be a valid date in YYYY-MM-DD'),
  },
  'Message is required and must be an object',
);

export type ChatSendDto = z.infer<typeof chatSendSchema>;
