import type { TransactionDto } from '../transaction/dto/transaction.dto.js';

// สิ่งที่ chat ticket บรรจุ: ผู้ใช้คนไหนขอ และ session ที่ออก ticket จบเมื่อไร
// socket จะปิดในวินาทีนั้น
export interface ChatTicketClaims {
  userId: string;
  sessionExpiresAt: number;
}

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  text: string;
}

// สาม tool ที่ต้องอนุมัติ ส่วนที่เหลือแค่อ่าน
export type ChatToolName =
  'create_transaction' | 'update_transaction' | 'delete_transaction';

export interface ChatApprovalAction {
  tool: ChatToolName;
  args: Record<string, unknown>;
  // แถวข้อมูล ณ ตอนนี้ สำหรับ update และ delete; null เมื่อไม่พบ หรือ
  // action นี้สร้างแถวใหม่
  current: TransactionDto | null;
}

export interface ChatApproval {
  // id ของ interrupt จาก checkpoint เป็นสิ่งเดียวที่ decision อ้างถึง
  id: string;
  actions: ChatApprovalAction[];
}

export interface ChatState {
  messages: ChatMessage[];
  approval: ChatApproval | null;
  busy: boolean;
}

export type ChatErrorCode = 'AGENT_FAILED';

export type ChatAckCode =
  'INVALID_INPUT' | 'CHAT_BUSY' | 'APPROVAL_PENDING' | 'NO_PENDING_APPROVAL';

export type ChatAck = { ok: true } | { ok: false; code: ChatAckCode };
