import { Injectable } from '@nestjs/common';
import { ChatOpenAI } from '@langchain/openai';
import { AppConfigService } from '../../config/app-config.service.js';

@Injectable()
export class ChatAgentService {
  // พาร์ท 1 ข้อ 1
  private readonly model: ChatOpenAI;

  constructor(config: AppConfigService) {
    this.model = new ChatOpenAI({
      model: config.llm.model,
      apiKey: config.llm.apiKey,
      configuration: { baseURL: config.llm.baseUrl },
    });
  }

  async *reply(userId: string, text: string): AsyncGenerator<string> {
    // พาร์ท 1 ข้อ 2
    const stream = await this.model.stream(text);
    for await (const chunk of stream) {
      if (chunk.text) {
        yield chunk.text;
      }
    }
  }

  async *resume(userId: string, approved: boolean): AsyncGenerator<string> {}

  async pendingApproval(userId: string): Promise<string[] | null> {
    return null;
  }

  async reset(userId: string): Promise<void> {}
}
