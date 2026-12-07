'use client';

import { TrashIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { CONNECTION_ERROR } from '@/lib/form';
import { deleteTransactionAction } from '../actions/delete-transaction.action';
import type { DeleteTransactionActionResult } from '../actions/transaction-action-result';

// The trash button of one row and its confirmation. A row has no field for the
// user to fix, so failures come back as one message and go to a toast.
export function DeleteTransactionButton({ id }: { id: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  // Held here and the dialog kept outside the button: the button unmounts
  // with the row as soon as the delete succeeds.
  const [confirmOpen, setConfirmOpen] = useState(false);

  function remove() {
    startTransition(async () => {
      let result: DeleteTransactionActionResult;

      try {
        result = await deleteTransactionAction({ id });
      } catch (error) {
        // Nothing reached the API, so the row is still there.
        console.error(error);
        toast.error(CONNECTION_ERROR);
        return;
      }

      if (!result.ok) {
        toast.error(result.formError);
      }

      // Also after a failure: TRANSACTION_NOT_FOUND means the list is out of
      // date (the row was deleted in another tab), and the page should stop
      // showing it. isPending lasts until the new list is up.
      startTransition(() => router.refresh());
    });
  }

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label="ลบรายการ"
        disabled={isPending}
        onClick={() => setConfirmOpen(true)}
      >
        {isPending ? <Spinner /> : <TrashIcon />}
      </Button>
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ลบรายการนี้ใช่ไหม</AlertDialogTitle>
            <AlertDialogDescription>ลบแล้วกู้คืนไม่ได้</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
            {/* Closes the dialog by itself; the spinner shows on the row's
                button meanwhile. */}
            <AlertDialogAction onClick={remove}>ลบ</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
