import 'server-only';

import { api, type ApiSuccess } from '@/lib/api';

// A 60-second ticket for the socket handshake. The access token stays in its
// httpOnly cookie and never reaches the browser, so the socket gets a ticket
// that is useless anywhere else instead.
//
// Throws ApiError on failure, UNAUTHENTICATED included.
export async function getChatTicket(): Promise<string> {
  const res = await api.post<ApiSuccess<{ ticket: string }>>('/chat/ticket');

  return res.data.data.ticket;
}
