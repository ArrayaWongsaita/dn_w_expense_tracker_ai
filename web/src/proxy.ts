import { NextResponse, type NextRequest } from 'next/server';
import { ACCESS_TOKEN_COOKIE } from '@/lib/session-cookie';

// หน้าที่เปิดให้คนที่ยังไม่ login ทุกหน้าอื่นต้อง login ก่อน หน้าใหม่จึงถูก
// ป้องกันไว้เองโดยไม่ต้องมาเพิ่มในรายการ (เหมือน global guard ของ API)
const PUBLIC_ROUTES = ['/login', '/register'];

// ส่งคนที่ยังไม่ login ไป /login และส่งคนที่ login แล้วออกจาก /login กับ
// /register เป็นการเช็คแบบหวังผลไว้ก่อน: ดูแค่ว่ามี cookie ไหม ไม่ตรวจ token
// เลย เพราะ Proxy ทำงานทุก request รวมถึง prefetch ถ้า cookie ปลอมก็ผ่านไปถึง
// หน้าเปล่าที่ไม่มีข้อมูล เพราะ API ตรวจ token ทุก request
export function proxy(request: NextRequest) {
  // Server Action เป็น POST ไปยังหน้าที่เรียกมัน การ redirect จะทำให้การเรียก
  // นั้นพัง แต่ละ action จึงตรวจสิ่งที่ตัวเองต้องใช้เอง
  if (request.headers.has('next-action')) {
    return NextResponse.next();
  }

  const isPublic = PUBLIC_ROUTES.includes(request.nextUrl.pathname);
  const isSignedIn = request.cookies.has(ACCESS_TOKEN_COOKIE);

  if (!isPublic && !isSignedIn) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (isPublic && isSignedIn) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export const config = {
  // ข้ามไฟล์ภายในของ Next.js และไฟล์ที่มีนามสกุล (ไฟล์ใน public/, favicon)
  // การ redirect จึงไม่ไปขวาง CSS, JS หรือรูปภาพ
  matcher: ['/((?!_next/static|_next/image|.*\\..*).*)'],
};
