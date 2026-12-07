import 'server-only';

import { redirect } from 'next/navigation';
import { ApiError } from './api';

// For Server Components. Call it in a catch block, then rethrow: it returns
// only when the error is something else.
//
//   try {
//     user = await getMe();
//   } catch (error) {
//     redirectIfUnauthenticated(error);
//     throw error;
//   }
//
// Checks the code, not the status: the API also answers 401 with
// INVALID_CREDENTIALS, which is a wrong password, not an expired session.
export function redirectIfUnauthenticated(error: unknown): void {
  if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') {
    // The route handler deletes the cookie, which a Server Component can't.
    redirect('/api/session/expired');
  }
}
