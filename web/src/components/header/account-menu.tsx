'use client';

import { ChevronDownIcon, LogOutIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { logoutAction } from '@/features/auth/actions/logout.action';
import { useChatStore } from '@/features/chat/store/chat.store';

// Stands in for the account button while the user loads: same height, so the
// header doesn't shift when the real one arrives.
export function AccountMenuFallback() {
  return <Skeleton className="h-8 w-32" />;
}

// The account button on the right of the header and its menu. The email is the
// only thing about the user this app shows, so it is the only field passed in.
export function AccountMenu({ email }: { email: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function logout() {
    // Before anything else: the next account in this tab must not find the
    // previous one's socket, messages or pending approval.
    useChatStore.getState().disconnect();

    startTransition(async () => {
      try {
        await logoutAction();
      } catch (error) {
        // The Next.js server was unreachable: the cookie is still there, so
        // stay on the page.
        console.error(error);
        return;
      }

      // Inside startTransition so isPending lasts until /login has rendered.
      startTransition(() => router.push('/login'));
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {/* min-w-0 and shrink: the button gives way first, so the logo keeps
            its one line on a narrow screen. */}
        <Button
          variant="ghost"
          aria-label="บัญชีของคุณ"
          className="min-w-0 shrink"
        >
          <span className="max-w-24 truncate sm:max-w-40">{email}</span>
          <ChevronDownIcon data-icon="inline-end" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          {/* The email as a heading: there is no profile page to open. */}
          <DropdownMenuLabel className="truncate">{email}</DropdownMenuLabel>
          <DropdownMenuItem disabled={isPending} onSelect={logout}>
            <LogOutIcon />
            ออกจากระบบ
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
