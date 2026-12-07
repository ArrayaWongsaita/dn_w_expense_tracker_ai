'use server';

import { ApiError } from '@/lib/api';
import { clearAccessToken } from '@/lib/session';
import { getChatTicket } from '../api/chat.api';
import type { GetChatTicketActionResult } from '../types';

const CONNECTION_ERROR = 'เชื่อมต่อแชทไม่ได้ กรุณาลองใหม่อีกครั้ง';
const UNAUTHENTICATED = 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่';

// The one thing the browser needs before it can open the socket, and the one
// reason it can't call the API itself. Called on every (re)connection attempt,
// so a ticket is only ever spent on the attempt that asked for it.
export async function getChatTicketAction(): Promise<GetChatTicketActionResult> {
  try {
    return { ok: true, ticket: await getChatTicket() };
  } catch (error) {
    if (!(error instanceof ApiError)) {
      console.error('getChatTicketAction: unexpected error', typeof error);
      return { ok: false, formError: CONNECTION_ERROR };
    }

    // Same rule as the other actions: drop the cookie and let the next render
    // find no session, rather than redirecting from here.
    if (error.code === 'UNAUTHENTICATED') {
      await clearAccessToken();
      return { ok: false, formError: UNAUTHENTICATED };
    }

    // Status and code only; ApiError carries no request data.
    console.error(
      `getChatTicketAction: API error ${error.status} ${error.code}`,
    );
    return { ok: false, formError: CONNECTION_ERROR };
  }
}
