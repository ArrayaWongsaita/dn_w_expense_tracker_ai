import {
  Injectable,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres';
import { ChatOpenAI } from '@langchain/openai';
import { createAgent } from 'langchain';
import { AppConfigService } from '../../config/app-config.service.js';

function systemPrompt(today: string): string {
  return `คุณเป็นผู้ช่วยจดรายรับรายจ่ายของแอป Expense Tracker
ตอบเป็นภาษาไทย สั้น กระชับ เป็นข้อความธรรมดา ไม่ใช้ markdown
วันนี้คือ ${today} ใช้วันนี้เมื่อผู้ใช้ไม่บอกวันที่`;
}

function today(): string {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
}

@Injectable()
export class ChatAgentService implements OnModuleInit, OnModuleDestroy {
  private readonly model: ChatOpenAI;

  // พาร์ท 3 ข้อ 1, 5
  private readonly checkpointer: PostgresSaver;

  constructor(config: AppConfigService) {
    this.model = new ChatOpenAI({
      model: config.llm.model,
      apiKey: config.llm.apiKey,
      configuration: { baseURL: config.llm.baseUrl },
    });
    // พาร์ท 3 ข้อ 5
    this.checkpointer = PostgresSaver.fromConnString(config.langgraph.url);
  }

  // พาร์ท 3 ข้อ 5
  async onModuleInit() {
    await this.checkpointer.setup();
  }

  async onModuleDestroy() {
    await this.checkpointer.end();
  }

  async *reply(userId: string, text: string): AsyncGenerator<string> {
    const stream = await this.buildAgent().stream(
      { messages: [{ role: 'user', content: text }] },
      // พาร์ท 3 ข้อ 3
      { ...this.runConfig(userId), streamMode: 'messages' },
    );

    for await (const [chunk, metadata] of stream) {
      if (metadata.langgraph_node === 'model_request' && chunk.text) {
        yield chunk.text;
      }
    }
  }

  async *resume(userId: string, approved: boolean): AsyncGenerator<string> {}

  async pendingApproval(userId: string): Promise<string[] | null> {
    return null;
  }

  async reset(userId: string): Promise<void> {
    // พาร์ท 3 ข้อ 4
    await this.checkpointer.deleteThread(userId);
  }

  private buildAgent() {
    return createAgent({
      model: this.model,
      systemPrompt: systemPrompt(today()),
      // พาร์ท 3 ข้อ 2
      checkpointer: this.checkpointer,
    });
  }

  // พาร์ท 3 ข้อ 3
  private runConfig(userId: string) {
    return { configurable: { thread_id: userId } };
  }
}
