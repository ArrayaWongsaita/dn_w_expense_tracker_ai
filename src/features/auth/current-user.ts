import 'server-only';

import { cache } from 'react';
import { redirectIfUnauthenticated } from '@/lib/session-redirect';
import { getMe } from './api/auth.api';
import type { User } from './types';

// The signed-in user, for Server Components. cache() makes every caller in one
// request share a single call to /auth/me; the next request calls it again,
// so nothing stale outlives a page load. An expired session redirects to
// /api/session/expired; other errors are thrown.
//
// It holds the email: pass Client Components only the fields they show.
export const getCurrentUser = cache(async (): Promise<User> => {
  try {
    return await getMe();
  } catch (error) {
    redirectIfUnauthenticated(error);
    throw error;
  }
});
