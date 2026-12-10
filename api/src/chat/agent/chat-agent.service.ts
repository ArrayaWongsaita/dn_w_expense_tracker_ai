import { Injectable } from '@nestjs/common';
import { setTimeout as sleep } from 'node:timers/promises';

@Injectable()
export class ChatAgentService {
  async *reply(userId: string, text: string): AsyncGenerator<string> {
    for (const char of `คุณพิมพ์ว่า: ${text}`) {
      await sleep(30);
      yield char;
    }
  }

  async *resume(userId: string, approved: boolean): AsyncGenerator<string> {}

  async pendingApproval(userId: string): Promise<string[] | null> {
    return null;
  }

  async reset(userId: string): Promise<void> {}
}
