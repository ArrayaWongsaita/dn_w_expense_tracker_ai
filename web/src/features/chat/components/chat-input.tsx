'use client';

import { SendIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { useChatStore } from '../store/chat.store';

// Enter sends, Shift+Enter starts a line. While an approval is pending the field
// is closed, because the API refuses a message until it is decided.
export function ChatInput() {
  const send = useChatStore((state) => state.send);
  const status = useChatStore((state) => state.status);
  const busy = useChatStore((state) => state.busy);
  const approval = useChatStore((state) => state.approval);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  // A Thai word is typed through an IME, and some browsers report Enter while it
  // is still composing; sending then would split the word.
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

      // On false the store shows why in the panel's alert and the text stays,
      // so the user can adjust it instead of retyping.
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
        // The API's limit; stopping the typing is kinder than a rejected message.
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
