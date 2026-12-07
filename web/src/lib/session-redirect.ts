import 'server-only';

import { redirect } from 'next/navigation';
import { ApiError } from './api';

// สำหรับ Server Component เรียกใน catch block แล้ว rethrow ต่อ: ฟังก์ชันนี้
// return เฉพาะตอนที่ error เป็นเรื่องอื่น
//
//   try {
//     user = await getMe();
//   } catch (error) {
//     redirectIfUnauthenticated(error);
//     throw error;
//   }
//
// เช็คที่ code ไม่ใช่ status เพราะ API ตอบ 401 พร้อม INVALID_CREDENTIALS ด้วย
// ซึ่งหมายถึงใส่รหัสผ่านผิด ไม่ใช่ session หมดอายุ
export function redirectIfUnauthenticated(error: unknown): void {
  if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') {
    // route handler เป็นตัวลบ cookie ซึ่ง Server Component ทำไม่ได้
    redirect('/api/session/expired');
  }
}
