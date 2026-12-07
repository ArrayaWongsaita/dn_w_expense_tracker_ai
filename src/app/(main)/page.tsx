import { Suspense } from 'react';
import { TransactionSkeleton } from '@/features/transaction/components/transaction-skeleton';
import { TransactionView } from '@/features/transaction/components/transaction-view';

// The page shell is static; the totals, form and rows stream in behind
// Suspense, which is where the session is read.
export default function HomePage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
      <Suspense fallback={<TransactionSkeleton />}>
        <TransactionView />
      </Suspense>
    </div>
  );
}
