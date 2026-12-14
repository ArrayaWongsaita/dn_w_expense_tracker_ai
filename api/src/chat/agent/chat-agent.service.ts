import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { setTimeout as sleep } from 'node:timers/promises';
import { ChatOpenAI } from '@langchain/openai';
import { AppConfigService } from '../../config/app-config.service.js';
import { createAgent, HumanMessage } from 'langchain';
import { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres';
import { MemorySaver } from '@langchain/langgraph';
import { TransactionService } from '../../transaction/transaction.service.js';
import { createTransactionTools } from './transaction.tools.js';

@Injectable()
export class ChatAgentService implements OnModuleInit, OnModuleDestroy {
  private readonly model: ChatOpenAI;
  private readonly checkpointer: PostgresSaver;

  constructor(
    config: AppConfigService,
    private readonly transactionsService: TransactionService,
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
      {
        messages: [new HumanMessage(text)],
      },
      {
        streamMode: 'messages',
        configurable: { thread_id: userId },
      },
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
      tools: createTransactionTools(this.transactionsService, userId),
      systemPrompt: systemPrompt(),
      checkpointer: this.checkpointer,
      // checkpointer: new MemorySaver()
    });
  }
}

function systemPrompt() {
  return `คุณเป็นผู้ช่วยจัดการรายรับรายจ่าย Expese Tracker
  คุณตอบเป็รภาษาไทย สั่น กระชับ เป็รข้อความธรรมดา ไม่ใช่ markdown 
  และลงทั้งประโยคด้วย ฮันนิ
  ใช้ tool ห้ามเดา `;
}
