'use client';

import { create } from 'zustand';
import { useSocketStore } from '@/shared/socket/socket.store';
import { chatMessageSchema } from '../schemas/chat-message.schema';
import type { ChatMessage, ChatSocketMessage } from '../types';

export interface ChatStoreState {
  messages: ChatMessage[];
  busy: boolean;
  error: string | null;
  approval: string[] | null;
}

interface ChatStoreActions {
  connect: () => void;
  disconnect: () => void;
  send: (text: string) => boolean;
  decide: (approved: boolean) => void;
  newChat: () => void;
  reset: () => void;
}

export type ChatStore = ChatStoreState & ChatStoreActions;

const INITIAL_STATE: ChatStoreState = {
  messages: [],
  busy: false,
  error: null,
  approval: null,
};

const CHAT_NAMESPACE = 'chat';

function newMessage(role: ChatMessage['role'], text: string): ChatMessage {
  return { id: crypto.randomUUID(), role, text };
}

function appendChunk(messages: ChatMessage[], text: string): ChatMessage[] {
  const last = messages.at(-1);

  if (last?.role === 'assistant') {
    return [...messages.slice(0, -1), { ...last, text: last.text + text }];
  }

  return [...messages, newMessage('assistant', text)];
}

export const useChatStore = create<ChatStore>()((set, get) => ({
  ...INITIAL_STATE,

  connect() {
    if (useSocketStore.getState().socket) {
      return;
    }

    const socket = useSocketStore.getState().connect(CHAT_NAMESPACE);

    socket.on('message:chunk', (payload: ChatSocketMessage) => {
      set((state) => ({ messages: appendChunk(state.messages, payload.text) }));
    });

    socket.on('message:done', () => set({ busy: false }));

    socket.on('approval:request', (approval: string[]) => set({ approval }));

    socket.on('connect', () => set({ error: null }));

    socket.on('connect_error', () => {
      set({ busy: false, error: 'เชื่อมต่อแชทไม่ได้' });
    });

    socket.on('disconnect', () => set({ busy: false }));
  },

  disconnect() {
    useSocketStore.getState().disconnect();
  },

  send(text) {
    const parsed = chatMessageSchema.safeParse({ text });

    if (!parsed.success) {
      set({ error: parsed.error.issues[0].message });
      return false;
    }

    if (get().busy) {
      return false;
    }

    if (get().approval) {
      set({ error: 'กรุณากดอนุญาตหรือไม่อนุญาตก่อน' });
      return false;
    }

    const socket = useSocketStore.getState().socket;

    if (!socket?.connected) {
      set({ error: 'ยังเชื่อมต่อแชทไม่ได้ ลองใหม่อีกครั้ง' });
      return false;
    }

    set((state) => ({
      busy: true,
      error: null,
      messages: [...state.messages, newMessage('user', parsed.data.text)],
    }));

    const payload: ChatSocketMessage = { text: parsed.data.text };
    socket.emit('message', payload);

    return true;
  },

  decide(approved) {
    const socket = useSocketStore.getState().socket;

    if (!get().approval || get().busy || !socket?.connected) {
      return;
    }

    set({ approval: null, busy: true, error: null });
    socket.emit('approval:decide', { approved });
  },

  newChat() {
    useSocketStore.getState().socket?.emit('chat:reset');
    set(INITIAL_STATE);
  },

  reset() {
    set(INITIAL_STATE);
  },
}));
