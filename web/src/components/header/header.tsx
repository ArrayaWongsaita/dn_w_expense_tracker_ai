import Link from 'next/link';
import { Suspense } from 'react';
import { Logo } from '@/components/logo';
import { getCurrentUser } from '@/features/auth/current-user';
import { AccountMenu, AccountMenuFallback } from './account-menu';

// Reads the session, so it sits behind Suspense: the rest of the header stays
// in the static shell and shows at once.
async function CurrentAccountMenu() {
  const user = await getCurrentUser();

  // Pick the field here: the whole user must not reach the Client Component.
  return <AccountMenu email={user.email} />;
}

// The top bar of every signed-in page: the app name on the left, the account
// menu on the right. It shows only what works; anything else comes with its
// feature.
export function Header() {
  return (
    <header className="sticky top-0 z-50 flex h-14 items-center justify-between gap-2 bg-card px-4 shadow-sm">
      <Link
        href="/"
        aria-label="Expense Tracker หน้าหลัก"
        className="shrink-0 whitespace-nowrap"
      >
        <Logo className="text-2xl" />
      </Link>
      <Suspense fallback={<AccountMenuFallback />}>
        <CurrentAccountMenu />
      </Suspense>
    </header>
  );
}
