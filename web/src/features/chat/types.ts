// สัญญา Socket.IO ตาม docs/superpowers/specs/2026-12-07-expense-chat-agent-design.md
// ฝั่ง web ประกาศ type ของตัวเองแทนที่จะ import จาก repo api

import type { Transaction } from '@/features/transaction/types';

export type ChatStatus = 'idle' | 'connecting' | 'connected' | 'error';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

// สาม tool ที่ต้องให้ผู้ใช้อนุมัติ
export type ChatWriteTool =
  'create_transaction' | 'update_transaction' | 'delete_transaction';

// การเขียนที่ agent อยากทำ `current` คือแถวในตอนนี้ ใช้กับ update และ delete
// เป็น null เมื่อ API หาแถวนั้นของผู้ใช้ไม่เจอ (id ของคนอื่น หรือแถวที่ถูกลบไป
// แล้ว)
export interface ChatAction {
  tool: ChatWriteTool;
  args: Record<string, unknown>;
  current: Transaction | null;
}

// การอนุมัติมาถึงตามลำดับที่ agent ขอ และคำตัดสินของ chat:decide ก็เรียงตาม
// ลำดับเดียวกันนั้น
export interface ChatApproval {
  id: string;
  actions: ChatAction[];
}

// ส่งมาทั้งก้อนหลังจบแต่ละรอบ ฝั่ง web จึงเอาสำเนาใหม่ทับไปเลย ไม่ต้อง patch
export interface ChatState {
  messages: ChatMessage[];
  approval: ChatApproval | null;
  busy: boolean;
}

export type ChatDecision = 'approve' | 'reject';

export type ChatAckCode =
  'INVALID_INPUT' | 'CHAT_BUSY' | 'APPROVAL_PENDING' | 'NO_PENDING_APPROVAL';

export type ChatAck = { ok: true } | { ok: false; code: ChatAckCode };

// event ที่เบราว์เซอร์ส่งออกไป พารามิเตอร์ตัวสุดท้ายคือ acknowledgement ซึ่ง
// socket.io-client ตัดออกจากการเรียกแล้วคืนให้ผ่าน emitWithAck()
export interface ChatClientEvents {
  'chat:sync': (ack: (result: ChatAck) => void) => void;
  'chat:send': (
    payload: { text: string; today: string },
    ack: (result: ChatAck) => void,
  ) => void;
  'chat:decide': (
    payload: { approvalId: string; decisions: ChatDecision[]; today: string },
    ack: (result: ChatAck) => void,
  ) => void;
  'chat:reset': (ack: (result: ChatAck) => void) => void;
}

// event ที่ API ส่งไปยังทุกแท็บของผู้ใช้
export interface ChatServerEvents {
  'chat:state': (state: ChatState) => void;
  'chat:token': (payload: { delta: string }) => void;
  'chat:error': (payload: { code: 'AGENT_FAILED' }) => void;
  'transactions:changed': () => void;
}

export type GetChatTicketActionResult =
  { ok: true; ticket: string } | { ok: false; formError: string };
