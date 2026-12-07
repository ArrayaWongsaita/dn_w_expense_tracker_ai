'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { useChatStore } from '../store/chat.store';

// The conversation. Plain text only: the agent is asked not to write markdown,
// and pre-wrap keeps its line breaks. Long words wrap instead of widening the
// panel, and the list follows the newest message.
export function ChatMessages() {
  const messages = useChatStore((state) => state.messages);
  const streaming = useChatStore((state) => state.streaming);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // The panel is the scroll container. 'nearest' keeps the page itself from
    // jumping while tokens arrive.
    bottom.current?.scrollIntoView({ block: 'nearest' });
  }, [messages, streaming]);

  if (messages.length === 0 && !streaming) {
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
      {streaming && (
        <div className="flex justify-start">
          <p className="max-w-[85%] rounded-lg bg-muted px-2.5 py-1.5 text-sm break-words whitespace-pre-wrap">
            {streaming}
          </p>
        </div>
      )}
      <div ref={bottom} />
    </div>
  );
}
