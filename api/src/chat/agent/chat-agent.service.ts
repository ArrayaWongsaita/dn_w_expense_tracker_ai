import { Injectable } from '@nestjs/common';
import { ChatOpenAI } from '@langchain/openai';
import { createAgent } from 'langchain';
import { AppConfigService } from '../../config/app-config.service.js';

// พาร์ท 2 ข้อ 1
function systemPrompt(today: string): string {
  return `คุณเป็นผู้ช่วยจดรายรับรายจ่ายของแอป Expense Tracker
ตอบเป็นภาษาไทย สั้น กระชับ เป็นข้อความธรรมดา ไม่ใช้ markdown
วันนี้คือ ${today} ใช้วันนี้เมื่อผู้ใช้ไม่บอกวันที่`;
}

function today(): string {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
}

@Injectable()
export class ChatAgentService {
  private readonly model: ChatOpenAI;

  constructor(config: AppConfigService) {
    this.model = new ChatOpenAI({
      model: config.llm.model,
      apiKey: config.llm.apiKey,
      configuration: { baseURL: config.llm.baseUrl },
    });
  }

  async *reply(userId: string, text: string): AsyncGenerator<string> {
    // พาร์ท 2 ข้อ 3
    const stream = await this.buildAgent().stream(
      { messages: [{ role: 'user', content: text }] },
      { streamMode: 'messages' },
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

  async reset(userId: string): Promise<void> {}

  // พาร์ท 2 ข้อ 2
  private buildAgent() {
    return createAgent({
      model: this.model,
      systemPrompt: systemPrompt(today()),
    });
  }
}
