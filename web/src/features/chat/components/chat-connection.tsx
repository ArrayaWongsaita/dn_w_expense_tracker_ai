'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useTransition } from 'react';
import { useChatStore } from '../store/chat.store';

// Owns the socket's lifetime for the page: one mount, one connection. It draws
// nothing, so the panel can open and close, and the page can re-render, without
// dropping the connection.
export function ChatConnection() {
  const router = useRouter();
  const connect = useChatStore((state) => state.connect);
  const disconnect = useChatStore((state) => state.disconnect);
  const dataVersion = useChatStore((state) => state.dataVersion);
  const [, startTransition] = useTransition();
  const refreshedVersion = useRef(dataVersion);

  useEffect(() => {
    connect();

    return () => disconnect();
  }, [connect, disconnect]);

  useEffect(() => {
    if (dataVersion === refreshedVersion.current) {
      return;
    }

    refreshedVersion.current = dataVersion;

    // The agent wrote a row: re-render the Server Components so the list and the
    // totals catch up. Inside a transition so the old list stays until the new
    // one is ready, as the conventions ask for a refresh after a mutation.
    startTransition(() => router.refresh());
  }, [dataVersion, router, startTransition]);

  return null;
}
