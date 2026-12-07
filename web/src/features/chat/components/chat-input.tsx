'use client';

import { SendIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { useChatStore } from '../store/chat.store';

// Enter คือส่ง Shift+Enter คือขึ้นบรรทัดใหม่ ระหว่างที่มีคำขออนุมัติค้างอยู่ช่อง
// พิมพ์จะถูกปิด เพราะ API ปฏิเสธข้อความจนกว่าคำขอนั้นจะถูกตัดสิน
export function ChatInput() {
  const send = useChatStore((state) => state.send);
  const status = useChatStore((state) => state.status);
  const busy = useChatStore((state) => state.busy);
  const approval = useChatStore((state) => state.approval);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  // คำภาษาไทยพิมพ์ผ่าน IME และบางเบราว์เซอร์รายงาน Enter ตั้งแต่ยัง compose อยู่
  // ถ้าส่งตอนนั้นคำจะถูกตัดขาด
  const composing = useRef(false);

  const awaitingApproval = approval !== null;
  const canSend =
    !awaitingApproval &&
    !busy &&
    !sending &&
    status === 'connected' &&
    text.trim().length > 0;

  async function submit(): Promise<void> {
    if (!canSend) {
      return;
    }

    setSending(true);

    try {
      const sent = await send(text);

      // ถ้าได้ false ทาง store จะบอกสาเหตุใน alert ของ panel และข้อความยังอยู่
      // ผู้ใช้จึงแก้ได้แทนที่จะต้องพิมพ์ใหม่
      if (sent) {
        setText('');
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex items-end gap-2">
      <Textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (
            event.key !== 'Enter' ||
            event.shiftKey ||
            composing.current ||
            event.nativeEvent.isComposing
          ) {
            return;
          }

          event.preventDefault();
          void submit();
        }}
        onCompositionStart={() => {
          composing.current = true;
        }}
        onCompositionEnd={() => {
          composing.current = false;
        }}
        rows={2}
        // ขีดจำกัดของ API การหยุดพิมพ์ไว้แต่แรกใจดีกว่าปล่อยให้ข้อความถูกปฏิเสธ
        maxLength={2000}
        placeholder={awaitingApproval ? 'ตอบคำขอด้านบนก่อน' : 'พิมพ์ข้อความ…'}
        aria-label="ข้อความถึงผู้ช่วย"
        disabled={awaitingApproval}
        className="max-h-32 min-h-16 resize-none"
      />
      <Button
        type="button"
        size="icon"
        aria-label="ส่งข้อความ"
        disabled={!canSend}
        onClick={() => void submit()}
      >
        {sending ? <Spinner /> : <SendIcon />}
      </Button>
    </div>
  );
}
