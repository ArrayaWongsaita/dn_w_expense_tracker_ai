'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { useChatStore } from '../store/chat.store';

// บทสนทนา เป็นข้อความล้วน pre-wrap ช่วยคงการขึ้นบรรทัดไว้ คำยาวจะตัดขึ้นบรรทัดใหม่
// แทนที่จะดัน panel ให้กว้างออกไป และรายการจะเลื่อนตามข้อความล่าสุด
export function ChatMessages() {
  const messages = useChatStore((state) => state.messages);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // panel เป็นตัวเลื่อน 'nearest' กันไม่ให้ตัวหน้าเว็บกระโดด
    bottom.current?.scrollIntoView({ block: 'nearest' });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        ยังไม่มีข้อความ พิมพ์เพื่อเริ่มคุยกับผู้ช่วย
      </p>
    );
  }

  return (
    <div role="log" aria-label="ข้อความแชท" className="flex flex-col gap-2">
      {messages.map((message) => (
        <div
          key={message.id}
          className={cn(
            'flex',
            message.role === 'user' ? 'justify-end' : 'justify-start',
          )}
        >
          <p
            className={cn(
              'max-w-[85%] rounded-lg px-2.5 py-1.5 text-sm break-words whitespace-pre-wrap',
              message.role === 'user'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-foreground',
            )}
          >
            {message.text}
          </p>
        </div>
      ))}
      <div ref={bottom} />
    </div>
  );
}
