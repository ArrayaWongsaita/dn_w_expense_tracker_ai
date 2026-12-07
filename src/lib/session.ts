import 'server-only';

import { cookies } from 'next/headers';
import { ACCESS_TOKEN_COOKIE } from './session-cookie';

// The cookie goes this many seconds before the token does, so a request sent
// just before expiry doesn't reach the API with an expired token.
const EXPIRY_BUFFER_SECONDS = 30;

// Keeps the API's access token in an httpOnly cookie, so browser JavaScript
// can never read it. The cookie expires shortly before the token.
export async function setAccessToken(token: string): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(ACCESS_TOKEN_COOKIE, token, {
    httpOnly: true,
    // Off in development: some browsers (Safari) drop Secure cookies on
    // http://localhost.
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    // maxAge, not expires: the browser counts it from when it receives the
    // cookie, so a wrong clock on the user's machine doesn't matter. 0 deletes
    // the cookie, which is right for a token that is about to expire anyway.
    maxAge: Math.max(
      0,
      readExpiry(token) - Math.floor(Date.now() / 1000) - EXPIRY_BUFFER_SECONDS,
    ),
  });
}

// The token to send to the API, or undefined when signed out. Not verified
// here: the API checks it on every request.
export async function getAccessToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
}

// Logs the browser out. The token itself stays valid until it expires: the
// API has no way to revoke it.
export async function clearAccessToken(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ACCESS_TOKEN_COOKIE);
}

// Reads the exp claim (seconds since epoch) without verifying the signature:
// the API verifies the token, this only decides when the cookie expires.
function readExpiry(token: string): number {
  const payload = token.split('.')[1] ?? '';
  const claims = JSON.parse(
    Buffer.from(payload, 'base64url').toString('utf8'),
  ) as { exp?: unknown };

  if (typeof claims.exp !== 'number') {
    throw new Error('The access token has no exp claim');
  }

  return claims.exp;
}
