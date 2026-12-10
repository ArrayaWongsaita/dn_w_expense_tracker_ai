import { Injectable } from '@nestjs/common';
import { setTimeout as sleep } from 'node:timers/promises';

// 👉 พาร์ท 2 ข้อ 1

// 👉 พาร์ท 7 ข้อ 1

@Injectable()
export class ChatAgentService {
  // 👉 พาร์ท 1 ข้อ 1, พาร์ท 3 ข้อ 1, พาร์ท 4 ข้อ 2

  // 👉 พาร์ท 3 ข้อ 5

  async *reply(userId: string, text: string): AsyncGenerator<string> {
    // 👉 พาร์ท 1 ข้อ 2, พาร์ท 2 ข้อ 3, พาร์ท 3 ข้อ 3, พาร์ท 7 ข้อ 2
    for (const char of `คุณพิมพ์ว่า: ${text}`) {
      await sleep(30);
      yield char;
    }
  }

  async *resume(userId: string, approved: boolean): AsyncGenerator<string> {
    // 👉 พาร์ท 7 ข้อ 4
  }

  async pendingApproval(userId: string): Promise<string[] | null> {
    // 👉 พาร์ท 7 ข้อ 3
    return null;
  }

  async reset(userId: string): Promise<void> {
    // 👉 พาร์ท 3 ข้อ 4
  }

  // 👉 พาร์ท 2 ข้อ 2, พาร์ท 3 ข้อ 3, พาร์ท 7 ข้อ 2, พาร์ท 8 ข้อ 1, พาร์ท 8 ข้อ 2
}
