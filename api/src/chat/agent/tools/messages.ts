// ไฟล์นี้ให้มาแล้ว ไม่ต้องแก้
import type { z } from 'zod';

// ข้อความคงที่ที่ผู้ใช้เห็น ต้องไม่มีรายละเอียดภายในเลย: ทั้ง model provider
// และผู้ใช้จะได้รับข้อความนี้ตรง ๆ
export const READ_FAILED_TEXT = 'อ่านข้อมูลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง';
export const WRITE_FAILED_TEXT =
  'ระบบขัดข้อง ทำรายการไม่สำเร็จ กรุณาตรวจสอบรายการก่อนลองใหม่';
export const NOT_FOUND_TEXT = 'ไม่พบรายการนี้ (อาจถูกลบไปแล้ว หรือไม่ใช่ของผู้ใช้)';

// แปลง error ของ zod เป็นข้อความสั้น ๆ ให้ model บอกผู้ใช้ได้
export function validationText(error: z.ZodError): string {
  const details = error.issues.map((issue) => {
    const field = issue.path.join('.');
    return field ? `${field}: ${issue.message}` : issue.message;
  });

  return `ข้อมูลไม่ถูกต้อง (${details.join(', ')})`;
}
