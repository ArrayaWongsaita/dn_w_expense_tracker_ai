import { redirect } from 'next/navigation';
import { clearAccessToken } from '@/lib/session';

// ที่ที่หน้าต่าง ๆ ไปเมื่อ API ปฏิเสธ token (401) Server Component ลบ cookie เอง
// ไม่ได้ และการ redirect ไป /login ทั้งที่ cookie ยังอยู่จะวนซ้ำ: proxy ส่งคนที่
// login แล้วจาก /login กลับไป / เพราะเป็น GET เว็บอื่นจึงลิงก์มาที่นี่เพื่อทำให้
// ผู้ใช้ออกจากระบบได้ ซึ่งอย่างแย่ที่สุดก็แค่ต้อง login ใหม่
export async function GET() {
  await clearAccessToken();
  redirect('/login');
}
