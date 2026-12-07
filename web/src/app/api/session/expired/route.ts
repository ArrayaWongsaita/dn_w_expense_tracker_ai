import { redirect } from 'next/navigation';
import { clearAccessToken } from '@/lib/session';

// Where a page goes when the API rejects the token (401). A Server Component
// can't delete cookies, and redirecting straight to /login with the cookie
// still set would loop: the proxy sends signed-in users from /login to /.
// Being a GET, another site can link here and sign the user out; the worst
// that does is make them sign in again.
export async function GET() {
  await clearAccessToken();
  redirect('/login');
}
