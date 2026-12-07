'use server';

import { ApiError } from '@/lib/api';
import { clearAccessToken } from '@/lib/session';
import { getChatTicket } from '../api/chat.api';
import type { GetChatTicketActionResult } from '../types';

const CONNECTION_ERROR = 'เชื่อมต่อแชทไม่ได้ กรุณาลองใหม่อีกครั้ง';
const UNAUTHENTICATED = 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่';

// สิ่งเดียวที่เบราว์เซอร์ต้องมีก่อนเปิด socket และเป็นเหตุผลเดียวที่มันเรียก API
// เองไม่ได้ ถูกเรียกทุกครั้งที่พยายาม (ต่อ) เชื่อมต่อ ticket จึงถูกใช้ไปเฉพาะกับ
// ความพยายามที่ขอมาเท่านั้น
export async function getChatTicketAction(): Promise<GetChatTicketActionResult> {
  try {
    return { ok: true, ticket: await getChatTicket() };
  } catch (error) {
    if (!(error instanceof ApiError)) {
      console.error('getChatTicketAction: unexpected error', typeof error);
      return { ok: false, formError: CONNECTION_ERROR };
    }

    // กฎเดียวกับ action ตัวอื่น: ลบ cookie แล้วปล่อยให้ render รอบถัดไปไม่เจอ
    // session แทนที่จะ redirect จากตรงนี้
    if (error.code === 'UNAUTHENTICATED') {
      await clearAccessToken();
      return { ok: false, formError: UNAUTHENTICATED };
    }

    // เอาแค่ status กับ code เพราะ ApiError ไม่มีข้อมูลของ request ติดมา
    console.error(
      `getChatTicketAction: API error ${error.status} ${error.code}`,
    );
    return { ok: false, formError: CONNECTION_ERROR };
  }
}
