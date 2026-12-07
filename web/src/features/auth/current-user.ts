import 'server-only';

import { cache } from 'react';
import { redirectIfUnauthenticated } from '@/lib/session-redirect';
import { getMe } from './api/auth.api';
import type { User } from './types';

// ผู้ใช้ที่ login อยู่ สำหรับ Server Component cache() ทำให้ทุกคนที่เรียกใน
// request เดียวกันใช้ผลจาก /auth/me รอบเดียวกัน request ถัดไปจึงเรียกใหม่ ไม่มี
// อะไรค้างเก่าข้ามการโหลดหน้า ถ้า session หมดอายุจะ redirect ไป
// /api/session/expired ส่วน error อื่นถูกโยนออกไป
//
// ค่าที่ได้มีอีเมลอยู่ ส่งให้ Client Component เฉพาะ field ที่มันแสดง
export const getCurrentUser = cache(async (): Promise<User> => {
  try {
    return await getMe();
  } catch (error) {
    redirectIfUnauthenticated(error);
    throw error;
  }
});
