import {
  Injectable,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres';
import { ChatOpenAI } from '@langchain/openai';
import { createAgent } from 'langchain';
import { AppConfigService } from '../../config/app-config.service.js';
import { TransactionService } from '../../transaction/transaction.service.js';
import { createTransactionTools } from './transaction.tools.js';

// พาร์ท 6 ข้อ 4
function systemPrompt(today: string): string {
  return `คุณเป็นผู้ช่วยจดรายรับรายจ่ายของแอป Expense Tracker
ตอบเป็นภาษาไทย สั้น กระชับ เป็นข้อความธรรมดา ไม่ใช้ markdown
วันนี้คือ ${today} ใช้วันนี้เมื่อผู้ใช้ไม่บอกวันที่
ใช้ tool เพื่อดูและจัดการรายการ ห้ามเดาข้อมูลหรือ id เอง
อย่าบอกว่าทำสำเร็จ ถ้าผลจาก tool ไม่ได้บอกเช่นนั้น
ก่อนแก้หรือลบ ให้หา id ด้วย list_transactions`;
}

function today(): string {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
}

@Injectable()
export class ChatAgentService implements OnModuleInit, OnModuleDestroy {
  private readonly model: ChatOpenAI;

  private readonly checkpointer: PostgresSaver;

  constructor(
    config: AppConfigService,
    private readonly transactionService: TransactionService,
  ) {
    this.model = new ChatOpenAI({
      model: config.llm.model,
      apiKey: config.llm.apiKey,
      configuration: { baseURL: config.llm.baseUrl },
    });
    this.checkpointer = PostgresSaver.fromConnString(config.langgraph.url);
  }

  async onModuleInit() {
    await this.checkpointer.setup();
  }

  async onModuleDestroy() {
    await this.checkpointer.end();
  }

  async *reply(userId: string, text: string): AsyncGenerator<string> {
    const stream = await this.buildAgent(userId).stream(
      { messages: [{ role: 'user', content: text }] },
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
    await this.checkpointer.deleteThread(userId);
  }

  private buildAgent(userId: string) {
    return createAgent({
      model: this.model,
      tools: createTransactionTools(this.transactionService, userId),
      systemPrompt: systemPrompt(today()),
      checkpointer: this.checkpointer,
    });
  }

  private runConfig(userId: string) {
    return { configurable: { thread_id: userId } };
  }
}
