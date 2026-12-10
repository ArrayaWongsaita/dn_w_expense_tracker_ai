'use server';

import { getAccessToken } from '@/lib/session';

// token สำหรับ handshake ของ socket เท่านั้น cookie เป็น httpOnly เบราว์เซอร์
// อ่านเองไม่ได้ จึงต้องขอผ่าน action นี้ คืน null ถ้ายังไม่ login
//
// ห้ามเก็บค่าที่ได้ไว้ใน state ให้ส่งตรงเข้า auth ของ socket.io เท่านั้น
export async function getSocketTokenAction(): Promise<string | null> {
  return (await getAccessToken()) ?? null;
}
