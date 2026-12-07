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

// ปุ่มถังขยะของแต่ละแถวและกล่องยืนยันของมัน แถวไม่มี field ให้ผู้ใช้แก้ ความ
// ล้มเหลวจึงคืนมาเป็นข้อความเดียวแล้วไปออกที่ toast
export function DeleteTransactionButton({ id }: { id: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  // เก็บ state ไว้ที่นี่และวาง dialog ไว้นอกปุ่ม เพราะปุ่มจะ unmount ไปพร้อมแถว
  // ทันทีที่ลบสำเร็จ
  const [confirmOpen, setConfirmOpen] = useState(false);

  function remove() {
    startTransition(async () => {
      let result: DeleteTransactionActionResult;

      try {
        result = await deleteTransactionAction({ id });
      } catch (error) {
        // ยังไม่ถึง API เลย แถวจึงยังอยู่
        console.error(error);
        toast.error(CONNECTION_ERROR);
        return;
      }

      if (!result.ok) {
        toast.error(result.formError);
      }

      // ทำแบบนี้แม้ตอนที่ล้มเหลวด้วย: TRANSACTION_NOT_FOUND แปลว่ารายการเก่าไป
      // แล้ว (แถวถูกลบในแท็บอื่น) หน้าไม่ควรแสดงมันต่อ isPending จะคงอยู่จนกว่า
      // รายการใหม่จะขึ้น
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
            {/* ปิด dialog ให้เอง ระหว่างนั้น spinner จะขึ้นที่ปุ่มของแถว */}
            <AlertDialogAction onClick={remove}>ลบ</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
