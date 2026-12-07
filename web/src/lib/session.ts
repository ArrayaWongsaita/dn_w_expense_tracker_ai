import 'server-only';

import { cookies } from 'next/headers';
import { ACCESS_TOKEN_COOKIE } from './session-cookie';

// cookie หมดอายุก่อน token เท่านี้วินาที request ที่ส่งมาใกล้ ๆ ตอนหมดอายุจึง
// ไม่ไปถึง API พร้อม token ที่หมดอายุแล้ว
const EXPIRY_BUFFER_SECONDS = 30;

// เก็บ access token ของ API ไว้ใน cookie แบบ httpOnly JavaScript ในเบราว์เซอร์
// จึงอ่านไม่ได้เลย โดย cookie จะหมดอายุก่อน token เล็กน้อย
export async function setAccessToken(token: string): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(ACCESS_TOKEN_COOKIE, token, {
    httpOnly: true,
    // ปิดในโหมด development เพราะบางเบราว์เซอร์ (Safari) ทิ้ง cookie แบบ
    // Secure บน http://localhost
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    // ใช้ maxAge ไม่ใช่ expires เพราะเบราว์เซอร์นับจากตอนที่ได้รับ cookie
    // นาฬิกาในเครื่องผู้ใช้ตั้งผิดก็ไม่กระทบ ส่วนค่า 0 คือลบ cookie ซึ่งตรงกับ
    // token ที่กำลังจะหมดอายุอยู่แล้ว
    maxAge: Math.max(
      0,
      readExpiry(token) - Math.floor(Date.now() / 1000) - EXPIRY_BUFFER_SECONDS,
    ),
  });
}

// token ที่จะส่งให้ API หรือ undefined เมื่อยังไม่ login ไม่มีการตรวจสอบที่นี่
// เพราะ API ตรวจมันทุก request
export async function getAccessToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
}

// ออกจากระบบฝั่งเบราว์เซอร์ ตัว token ยังใช้ได้จนกว่าจะหมดอายุ เพราะ API ไม่มี
// ทางเพิกถอนมัน
export async function clearAccessToken(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ACCESS_TOKEN_COOKIE);
}

// อ่าน claim exp (วินาทีนับจาก epoch) โดยไม่ตรวจสอบ signature เพราะ API เป็น
// ตัวตรวจ token ที่นี่แค่ใช้ตัดสินว่า cookie จะหมดอายุเมื่อไร
function readExpiry(token: string): number {
  const payload = token.split('.')[1] ?? '';
  const claims = JSON.parse(
    Buffer.from(payload, 'base64url').toString('utf8'),
  ) as { exp?: unknown };

  if (typeof claims.exp !== 'number') {
    throw new Error('The access token has no exp claim');
  }

  return claims.exp;
}
