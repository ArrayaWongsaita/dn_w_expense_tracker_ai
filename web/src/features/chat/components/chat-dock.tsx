'use client';

import { MessageCircleIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { useChatStore } from '../store/chat.store';
import { ChatPanel } from './chat-panel';

// Where the panel lives. Wide screens: a column next to the transactions, stuck
// below the header and scrolling inside itself. Narrow screens: a sheet opened
// from a floating button, which carries a dot while an approval is waiting.
export function ChatDock() {
  const approval = useChatStore((state) => state.approval);
  const [open, setOpen] = useState(false);

  return (
    <>
      <aside className="sticky top-[4.5rem] hidden h-[calc(100dvh-5.5rem)] lg:block">
        <ChatPanel />
      </aside>
      <Button
        type="button"
        size="icon-lg"
        className="fixed right-4 bottom-4 z-40 size-12 shadow-lg lg:hidden"
        aria-label={approval ? 'เปิดแชท มีคำขอรออยู่' : 'เปิดแชท'}
        onClick={() => setOpen(true)}
      >
        <MessageCircleIcon />
        {approval && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-1.5 size-2 rounded-full bg-destructive"
          />
        )}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        {/* The panel brings its own header, so the sheet's title is only for
            assistive tech. */}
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
