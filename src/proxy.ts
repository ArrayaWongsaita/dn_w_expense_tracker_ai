import { NextResponse, type NextRequest } from 'next/server';
import { ACCESS_TOKEN_COOKIE } from '@/lib/session-cookie';

// Pages for signed-out users. Every other page requires sign-in, so a new page
// is protected without being listed (like the API's global guard).
const PUBLIC_ROUTES = ['/login', '/register'];

// Sends signed-out users to /login and signed-in users away from /login and
// /register. An optimistic check: it only looks for the cookie and never
// verifies the token, because Proxy runs on every request, prefetches
// included. A fake cookie gets through to an empty page but no data: the API
// verifies the token on every request.
export function proxy(request: NextRequest) {
  // Server Actions are POSTs to the page that calls them; a redirect would
  // break the call. Each action checks what it needs itself.
  if (request.headers.has('next-action')) {
    return NextResponse.next();
  }

  const isPublic = PUBLIC_ROUTES.includes(request.nextUrl.pathname);
  const isSignedIn = request.cookies.has(ACCESS_TOKEN_COOKIE);

  if (!isPublic && !isSignedIn) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (isPublic && isSignedIn) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Skip Next.js internals and files with an extension (public/ assets,
  // favicon), so redirects never block CSS, JS or images.
  matcher: ['/((?!_next/static|_next/image|.*\\..*).*)'],
};
