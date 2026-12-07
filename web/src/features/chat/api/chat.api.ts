import 'server-only';

import { api, type ApiSuccess } from '@/lib/api';

// ticket อายุ 60 วินาทีสำหรับ handshake ของ socket access token ยังอยู่ใน cookie
// แบบ httpOnly และไม่เคยไปถึงเบราว์เซอร์ socket จึงได้ ticket ที่เอาไปใช้ที่อื่น
// ไม่ได้แทน
//
// โยน ApiError เมื่อล้มเหลว รวมถึง UNAUTHENTICATED
export async function getChatTicket(): Promise<string> {
  const res = await api.post<ApiSuccess<{ ticket: string }>>('/chat/ticket');

  return res.data.data.ticket;
}
