'use server';

import { clearAccessToken } from '@/lib/session';

// Only removes the cookie: the API keeps no sessions, so there is nothing to
// tell it. Deleting a cookie can't fail, so there is no error result.
export async function logoutAction(): Promise<void> {
  await clearAccessToken();
}
