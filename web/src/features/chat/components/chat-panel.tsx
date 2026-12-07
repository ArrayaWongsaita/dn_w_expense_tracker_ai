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

// panel ทั้งใบ: header ที่มีปุ่มเริ่มใหม่ บทสนทนา (ซึ่งเลื่อนได้) คำขออนุมัติที่
// ค้างอยู่ แล้วก็ช่องพิมพ์ `onClose` ส่งมาเฉพาะจาก sheet ซึ่งไม่มีที่ให้ปุ่มปิด
// ของตัวเองข้าง ๆ ปุ่มเริ่มใหม่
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
            // ระหว่างที่ API กำลังคิดอยู่ มันจะตอบ CHAT_BUSY จึงไม่ต้องถามไป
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
            {/* handshake ที่ถูกปฏิเสธทำให้ client หยุดเอง จึงเสนอให้ลองใหม่ด้วย
                ticket ใหม่ ส่วน error จาก ack ไม่มีปุ่มนี้ */}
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
          {/* ใส่ key ไว้: คำขออนุมัติถัดไปเป็นการ์ดใบใหม่ คำตอบที่เลือกไว้ของใบนี้
              (และสถานะปิดปุ่มหลังส่ง) จึงต้องไม่ค้างมาถึงใบใหม่ */}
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
