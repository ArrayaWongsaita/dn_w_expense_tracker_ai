// ไฟล์นี้ให้มาแล้ว ไม่ต้องแก้
import { randomUUID } from 'node:crypto';
import type { BaseMessage } from '@langchain/core/messages';
import type { ChatMessage, ChatRole } from '../chat.types.js';

/**
 * ประวัติแชทชั่วคราวในหน่วยความจำ ใช้ในช่วงแรกของแล็บก่อนเรียนเรื่อง memory
 * ข้อมูลหายเมื่อ API รีสตาร์ท และแยกกันตาม id ของผู้ใช้
 */
export class InMemoryHistory {
  private readonly byUser = new Map<string, ChatMessage[]>();

  add(userId: string, role: ChatRole, text: string): void {
    const messages = this.byUser.get(userId) ?? [];

    messages.push({ id: randomUUID(), role, text });
    this.byUser.set(userId, messages);
  }

  list(userId: string): ChatMessage[] {
    return this.byUser.get(userId) ?? [];
  }

  clear(userId: string): void {
    this.byUser.delete(userId);
  }
}

/**
 * แปลงข้อความ LangChain เป็นข้อความที่หน้าแชทแสดง
 *
 * เอาเฉพาะสิ่งที่ผู้ใช้พูดและสิ่งที่ agent พูด โดยไม่มี tool call ผลลัพธ์ของ
 * tool หรือข้อความว่าง
 */
export function toChatMessages(
  messages: BaseMessage[] | undefined,
): ChatMessage[] {
  if (!messages) {
    return [];
  }

  const result: ChatMessage[] = [];

  messages.forEach((message, index) => {
    const role =
      message.type === 'human'
        ? 'user'
        : message.type === 'ai'
          ? 'assistant'
          : null;

    if (!role || !message.text.trim()) {
      return;
    }

    result.push({
      id: message.id ?? `${role}-${index}`,
      role,
      text: message.text,
    });
  });

  return result;
}
