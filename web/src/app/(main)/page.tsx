import { Suspense } from 'react';
import { ChatConnection } from '@/features/chat/components/chat-connection';
import { ChatDock } from '@/features/chat/components/chat-dock';
import { TransactionSkeleton } from '@/features/transaction/components/transaction-skeleton';
import { TransactionView } from '@/features/transaction/components/transaction-view';

// The page shell is static; the totals, form and rows stream in behind Suspense,
// which is where the session is read. The chat sits beside them on a wide screen
// and in a sheet on a narrow one.
export default function HomePage() {
  return (
    <div className="mx-auto w-full max-w-3xl p-4 lg:max-w-6xl">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <div className="min-w-0">
          <Suspense fallback={<TransactionSkeleton />}>
            <TransactionView />
          </Suspense>
        </div>
        <ChatDock />
      </div>
      {/* Outside the panel's own tree: opening or closing the sheet must not
          drop the socket. */}
      <ChatConnection />
    </div>
  );
}
