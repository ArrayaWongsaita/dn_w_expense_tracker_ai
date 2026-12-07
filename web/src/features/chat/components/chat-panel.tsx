'use client';

import { CircleAlertIcon, RotateCcwIcon, XIcon } from 'lucide-react';
import { useState } from 'react';
import { Alert, AlertAction, AlertTitle } from '@/components/ui/alert';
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
import { Card } from '@/components/ui/card';
import { useChatStore } from '../store/chat.store';
import { ApprovalCard } from './approval-card';
import { ChatInput } from './chat-input';
import { ChatMessages } from './chat-messages';

// The whole panel: a header with the reset, the conversation (which scrolls), the
// pending approval, then the input. `onClose` is passed only by the sheet, which
// has no room for its own close button next to the reset.
export function ChatPanel({ onClose }: { onClose?: () => void }) {
  const status = useChatStore((state) => state.status);
  const busy = useChatStore((state) => state.busy);
  const approval = useChatStore((state) => state.approval);
  const error = useChatStore((state) => state.error);
  const connect = useChatStore((state) => state.connect);
  const reset = useChatStore((state) => state.reset);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const connecting = status === 'idle' || status === 'connecting';

  return (
    <Card className="flex h-full min-h-0 flex-col gap-0 overflow-hidden py-0">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2">
        <h2 className="font-heading text-base font-medium">ผู้ช่วย</h2>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            // The API answers CHAT_BUSY while it is thinking, so don't ask.
            disabled={status !== 'connected' || busy}
            onClick={() => setConfirmOpen(true)}
          >
            <RotateCcwIcon data-icon="inline-start" />
            เริ่มแชทใหม่
          </Button>
          {onClose && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="ปิดแชท"
              onClick={onClose}
            >
              <XIcon />
            </Button>
          )}
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
        {error && (
          <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertTitle>{error}</AlertTitle>
            {/* A refused handshake stops the client on its own: offer a new
                attempt with a fresh ticket. Ack errors have no such button. */}
            {status === 'error' && (
              <AlertAction>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={connect}
                >
                  ลองอีกครั้ง
                </Button>
              </AlertAction>
            )}
          </Alert>
        )}
        {connecting && !error && (
          <p className="text-sm text-muted-foreground">กำลังเชื่อมต่อ…</p>
        )}
        <ChatMessages />
      </div>
      {approval && (
        <div className="max-h-72 shrink-0 overflow-y-auto border-t p-3">
          {/* Keyed: the next approval is a new card, so the answers chosen for
              this one (and the disabled state after sending) must not carry
              over. */}
          <ApprovalCard key={approval.id} approval={approval} />
        </div>
      )}
      <div className="shrink-0 border-t p-3">
        <ChatInput />
      </div>
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>เริ่มแชทใหม่ใช่ไหม</AlertDialogTitle>
            <AlertDialogDescription>
              ประวัติแชทจะหายไป และคำขอที่ค้างอยู่จะถูกยกเลิก
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
            <AlertDialogAction onClick={() => void reset()}>
              เริ่มแชทใหม่
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
