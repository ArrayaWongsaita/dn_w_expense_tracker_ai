'use client';

import { create } from 'zustand';
import { useSocketStore } from '@/shared/socket/socket.store';
import { chatMessageSchema } from '../schemas/chat-message.schema';
import type { ChatMessage, ChatSocketMessage } from '../types';

export interface ChatStoreState {
  messages: ChatMessage[];
  // true ระหว่างรอคำตอบ ช่องพิมพ์จะถูกปิด
  busy: boolean;
  error: string | null;
  // ข้อความของสิ่งที่ agent ขออนุญาตทำ (เพิ่ม แก้ ลบ) ไม่มีก็เป็น null
  approval: string[] | null;
}

interface ChatStoreActions {
  // ต่อ socket namespace "chat" และฟังคำตอบ เรียกตอน ChatDock mount
  connect: () => void;
  // เรียกตอน ChatDock unmount เช่นตอน logout แล้วออกจากหน้า
  disconnect: () => void;
  // emit ข้อความไป NestJS คืน false เมื่อส่งไม่ได้ ช่องพิมพ์จึงเก็บข้อความไว้
  send: (text: string) => boolean;
  // ตอบคำขออนุญาต แล้ว agent จะทำงานต่อ
  decide: (approved: boolean) => void;
  // ปุ่ม "เริ่มแชทใหม่": ล้างหน้าจอ และให้ API ลบประวัติที่ agent จำไว้ด้วย
  newChat: () => void;
  // ล้างหน้าจออย่างเดียว ใช้ตอน logout (ประวัติใน API ยังอยู่)
  reset: () => void;
}

export type ChatStore = ChatStoreState & ChatStoreActions;

const INITIAL_STATE: ChatStoreState = {
  // chat
  messages: [],
  busy: false,
  error: null,
  approval: null,
};

const CHAT_NAMESPACE = 'chat';

function newMessage(role: ChatMessage['role'], text: string): ChatMessage {
  return { id: crypto.randomUUID(), role, text };
}

// ต่อ token ท้ายคำตอบของผู้ช่วยที่กำลังพิมพ์อยู่ ถ้ายังไม่มี (token แรก)
// ให้สร้างข้อความใหม่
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
    // ต่ออยู่แล้ว ไม่ต้องผูก listener ซ้ำ
    if (useSocketStore.getState().socket) {
      return;
    }

    const socket = useSocketStore.getState().connect(CHAT_NAMESPACE);

    // คำตอบของ agent ทยอยมาทีละส่วน
    socket.on('message:chunk', (payload: ChatSocketMessage) => {
      set((state) => ({ messages: appendChunk(state.messages, payload.text) }));
    });

    // ตอบจบแล้ว ปลด busy ให้พิมพ์ข้อความถัดไปได้
    socket.on('message:done', () => set({ busy: false }));

    // agent หยุดรออนุญาต แสดงการ์ดพร้อมปุ่มให้ผู้ใช้กด
    socket.on('approval:request', (approval: string[]) => set({ approval }));

    socket.on('connect', () => set({ error: null }));

    // token ใช้ไม่ได้ (message "Unauthorized") หรือ server ปิดอยู่
    socket.on('connect_error', () => {
      set({ busy: false, error: 'เชื่อมต่อแชทไม่ได้' });
    });

    // หลุดระหว่างรอคำตอบ คำตอบนั้นจะไม่มาแล้ว จึงปลด busy
    socket.on('disconnect', () => set({ busy: false }));
  },

  disconnect() {
    useSocketStore.getState().disconnect();
  },

  send(text) {
    // ตรวจซ้ำด้วย schema เดียวกับฟอร์ม เพราะ store เรียกได้จากที่อื่นนอกฟอร์ม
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

    // ส่งไป ChatGateway.handleMessage() ใน NestJS คำตอบกลับมาที่
    // "message:chunk" และ "message:done" ใน connect()
    const payload: ChatSocketMessage = { text: parsed.data.text };
    socket.emit('message', payload);

    return true;
  },

  decide(approved) {
    const socket = useSocketStore.getState().socket;

    if (!get().approval || get().busy || !socket?.connected) {
      return;
    }

    // ซ่อนการ์ด แล้วรอคำตอบของ agent ทาง "message:chunk" เหมือนตอนส่งข้อความ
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
