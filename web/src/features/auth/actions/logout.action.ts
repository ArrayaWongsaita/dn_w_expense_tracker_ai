'use server';

import { clearAccessToken } from '@/lib/session';

// ลบแค่ cookie เพราะ API ไม่ได้เก็บ session ไว้ จึงไม่มีอะไรต้องบอกมัน การลบ
// cookie ไม่มีทางล้มเหลว ผลลัพธ์จึงไม่มีกรณี error
export async function logoutAction(): Promise<void> {
  await clearAccessToken();
}
