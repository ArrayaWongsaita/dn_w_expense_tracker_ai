// ไฟล์นี้ให้มาแล้ว ไม่ต้องแก้
import type { ChatMessage } from '../chat.types.js';

// คำขอที่รอผู้ใช้อนุญาต หนึ่ง action ต่อหนึ่ง tool call ที่ agent ขอ
// ระบบจะเติมข้อมูลรายการเดิม (current) ให้การ์ดเอง
export interface PendingApproval {
  // id ของ interrupt ใน checkpoint ใช้ส่งกลับตอนตัดสินใจ
  id: string;
  actions: { tool: string; args: Record<string, unknown> }[];
}

// สิ่งที่ผู้ใช้เลือกได้สำหรับแต่ละ action: อนุญาตหรือไม่อนุญาต
export type ApprovalDecision = 'approve' | 'reject';

// รอยต่อระหว่างงานระบบกับงานของ agent: ระบบเรียกได้เฉพาะเมธอดเหล่านี้
export interface ChatEngineContract {
  reply(
    userId: string,
    text: string,
    today: string,
    onToken: (delta: string) => void,
  ): Promise<void>;

  // ข้อความที่จะแสดงในหน้าแชท เรียงเก่าไปใหม่
  history(userId: string): Promise<ChatMessage[]>;

  // คำขอที่ค้างอยู่ หรือ null เมื่อไม่มี
  pendingApproval(userId: string): Promise<PendingApproval | null>;

  // ทำต่อหลังผู้ใช้ตัดสินใจ หนึ่ง decision ต่อหนึ่ง action ตามลำดับ
  resume(
    userId: string,
    decisions: ApprovalDecision[],
    today: string,
    onToken: (delta: string) => void,
  ): Promise<void>;

  // เริ่มแชทใหม่: ลบประวัติของคนนี้ทั้งหมด
  reset(userId: string): Promise<void>;
}
