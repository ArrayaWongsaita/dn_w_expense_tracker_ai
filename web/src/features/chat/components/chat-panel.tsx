'use client';

import { CircleAlertIcon, RotateCcwIcon, XIcon } from 'lucide-react';
import { useState } from 'react';
import { Alert, AlertTitle } from '@/components/ui/alert';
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
import { ChatApproval } from './chat-approval';
import { ChatInput } from './chat-input';
import { ChatMessages } from './chat-messages';

// panel ทั้งใบ: header ที่มีปุ่มเริ่มใหม่ บทสนทนา (ซึ่งเลื่อนได้) แล้วก็ช่องพิมพ์
// `onClose` ส่งมาเฉพาะจาก sheet ซึ่งไม่มีที่ให้ปุ่มปิดของตัวเองข้าง ๆ ปุ่มเริ่มใหม่
export function ChatPanel({ onClose }: { onClose?: () => void }) {
  const busy = useChatStore((state) => state.busy);
  const error = useChatStore((state) => state.error);
  const newChat = useChatStore((state) => state.newChat);
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <Card className="flex h-full min-h-0 flex-col gap-0 overflow-hidden py-0">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2">
        <h2 className="font-heading text-base font-medium">ผู้ช่วย</h2>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={busy}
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
          </Alert>
        )}
        <ChatMessages />
        <ChatApproval />
      </div>
      <div className="shrink-0 border-t p-3">
        <ChatInput />
      </div>
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>เริ่มแชทใหม่ใช่ไหม</AlertDialogTitle>
            <AlertDialogDescription>
              ประวัติแชทจะหายไป
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
            <AlertDialogAction onClick={newChat}>
              เริ่มแชทใหม่
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
