import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

// ข้อความที่แสดงเมื่อเรียก Server Action ไม่สำเร็จเลย เพราะตัว action เองไม่เคย
// throw แปลว่าเซิร์ฟเวอร์ Next.js ต่อไม่ติดหรือพังไปแล้ว
export const CONNECTION_ERROR = 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาลองใหม่อีกครั้ง';

export interface ServerErrors<T extends FieldValues> {
  fieldErrors: Partial<Record<Path<T>, string>>;
  formError?: string;
}

// แสดง error ที่ Server Action คืนมา: error ของ field ไปอยู่ที่ field นั้น และ
// formError เป็น root error ซึ่ง RHF จะล้างให้เองตอน submit ครั้งถัดไป
export function setServerErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  { fieldErrors, formError }: ServerErrors<T>,
): void {
  const entries = Object.entries(fieldErrors) as Array<
    [Path<T>, string | undefined]
  >;

  for (const [name, message] of entries) {
    if (message) {
      setError(name, { type: 'server', message });
    }
  }

  if (formError) {
    setError('root.server', { message: formError });
  }
}
