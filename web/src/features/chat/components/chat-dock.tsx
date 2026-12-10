'use client';

import { MessageCircleIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { useSocketStore } from '@/shared/socket/socket.store';
import { useChatStore } from '../store/chat.store';
import { ChatPanel } from './chat-panel';

// ที่อยู่ของ panel จอกว้าง: คอลัมน์ข้างรายการ ยึดอยู่ใต้ header และเลื่อนใน
// ตัวเอง จอแคบ: sheet ที่เปิดจากปุ่มลอย
export function ChatDock() {
  const [open, setOpen] = useState(false);
  const connect = useChatStore((state) => state.connect);
  const disconnect = useChatStore((state) => state.disconnect);
  const router = useRouter();
  // ต่อ socket ที่นี่ที่เดียว เพราะ ChatPanel ถูก render สองที่ (คอลัมน์และ sheet)
  useEffect(() => {
    connect();

    // agent เพิ่ม แก้ หรือลบรายการ: โหลดข้อมูลของหน้าใหม่ รายการและยอดรวมจะอัปเดตเอง
    const socket = useSocketStore.getState().socket;
    const refresh = () => router.refresh();
    socket?.on('transactions:changed', refresh);

    return () => {
      socket?.off('transactions:changed', refresh);
      disconnect();
    };
  }, [connect, disconnect, router]);

  return (
    <>
      <aside className="sticky top-[4.5rem] hidden h-[calc(100dvh-5.5rem)] lg:block">
        <ChatPanel />
      </aside>
      <Button
        type="button"
        size="icon-lg"
        className="fixed right-4 bottom-4 z-40 size-12 shadow-lg lg:hidden"
        aria-label="เปิดแชท"
        onClick={() => setOpen(true)}
      >
        <MessageCircleIcon />
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        {/* panel มี header ของตัวเองอยู่แล้ว title ของ sheet จึงมีไว้ให้
            assistive tech เท่านั้น */}
        <SheetContent
          side="right"
          showCloseButton={false}
          className="w-full gap-0 p-0 sm:max-w-md"
        >
          <SheetTitle className="sr-only">ผู้ช่วย</SheetTitle>
          <SheetDescription className="sr-only">
            คุยกับผู้ช่วยเรื่องรายรับรายจ่าย
          </SheetDescription>
          <div className="min-h-0 flex-1">
            <ChatPanel onClose={() => setOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
