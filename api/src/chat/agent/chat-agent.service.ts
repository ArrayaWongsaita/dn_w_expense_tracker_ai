import {
  Injectable,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Command } from '@langchain/langgraph';
import { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres';
import { ChatOpenAI } from '@langchain/openai';
import {
  createAgent,
  createMiddleware,
  humanInTheLoopMiddleware,
  type Decision,
  ToolMessage,
  type HITLRequest,
} from 'langchain';
import { AppConfigService } from '../../config/app-config.service.js';
import { TransactionService } from '../../transaction/transaction.service.js';
import { createTransactionTools } from './transaction.tools.js';

function systemPrompt(today: string): string {
  return `คุณเป็นผู้ช่วยจดรายรับรายจ่ายของแอป Expense Tracker
ตอบเป็นภาษาไทย สั้น กระชับ เป็นข้อความธรรมดา ไม่ใช้ markdown
วันนี้คือ ${today} ใช้วันนี้เมื่อผู้ใช้ไม่บอกวันที่
ใช้ tool เพื่อดูและจัดการรายการ ห้ามเดาข้อมูลหรือ id เอง
อย่าบอกว่าทำสำเร็จ ถ้าผลจาก tool ไม่ได้บอกเช่นนั้น
ก่อนแก้หรือลบ ให้หา id ด้วย list_transactions
เมื่อจะเพิ่ม แก้ หรือลบ ให้เรียก tool ทันที ไม่ต้องถามยืนยันเป็นข้อความ เพราะแอปจะแสดงปุ่มให้ผู้ใช้อนุญาตเอง`;
}

function today(): string {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
}

// พาร์ท 8 ข้อ 2
const WRITE_TOOLS = [
  'create_transaction',
  'update_transaction',
  'delete_transaction',
];

const approvalMiddleware = humanInTheLoopMiddleware({
  interruptOn: {
    create_transaction: {
      allowedDecisions: ['approve', 'reject'],
      description: ({ args }) =>
        `เพิ่ม${args.type === 'INCOME' ? 'รายรับ' : 'รายจ่าย'} ${args.category} ${args.amount} บาท (${args.transactionDate})`,
    },
    update_transaction: {
      allowedDecisions: ['approve', 'reject'],
      description: ({ args }) => `แก้ไขรายการ ${JSON.stringify(args)}`,
    },
    delete_transaction: {
      allowedDecisions: ['approve', 'reject'],
      description: ({ args }) => `ลบรายการ ${args.id}`,
    },
  },
});

@Injectable()
export class ChatAgentService implements OnModuleInit, OnModuleDestroy {
  private readonly model: ChatOpenAI;

  private readonly checkpointer: PostgresSaver;

  constructor(
    config: AppConfigService,
    private readonly transactionService: TransactionService,
    // พาร์ท 8 ข้อ 1
    private readonly events: EventEmitter2,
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
    yield* this.run(userId, { messages: [{ role: 'user', content: text }] });
  }

  async *resume(userId: string, approved: boolean): AsyncGenerator<string> {
    const decision: Decision = approved
      ? { type: 'approve' }
      : { type: 'reject', message: 'ผู้ใช้ไม่อนุญาต' };

    const pending = (await this.pendingApproval(userId)) ?? [];
    const decisions = pending.map(() => decision);

    yield* this.run(userId, new Command({ resume: { decisions } }));
  }

  async pendingApproval(userId: string): Promise<string[] | null> {
    const agent = this.buildAgent(userId);
    const state = await agent.graph.getState(this.runConfig(userId));

    const request = state.tasks[0]?.interrupts[0]?.value as
      HITLRequest | undefined;

    return request
      ? request.actionRequests.map(
          (action) => action.description ?? action.name,
        )
      : null;
  }

  async reset(userId: string): Promise<void> {
    await this.checkpointer.deleteThread(userId);
  }

  private buildAgent(userId: string) {
    return createAgent({
      model: this.model,
      tools: createTransactionTools(this.transactionService, userId),
      systemPrompt: systemPrompt(today()),
      // พาร์ท 8 ข้อ 3
      middleware: [approvalMiddleware, this.notifyChanges(userId)],
      checkpointer: this.checkpointer,
    });
  }

  private runConfig(userId: string) {
    return { configurable: { thread_id: userId } };
  }

  private async *run(
    userId: string,
    input: { messages: { role: 'user'; content: string }[] } | Command,
  ): AsyncGenerator<string> {
    const stream = await this.buildAgent(userId).stream(input, {
      ...this.runConfig(userId),
      streamMode: 'messages',
    });

    for await (const [chunk, metadata] of stream) {
      if (metadata.langgraph_node === 'model_request' && chunk.text) {
        yield chunk.text;
      }
    }
  }

  // พาร์ท 8 ข้อ 2
  private notifyChanges(userId: string) {
    return createMiddleware({
      name: 'NotifyChanges',
      wrapToolCall: async (request, handler) => {
        const result = await handler(request);

        const changed =
          WRITE_TOOLS.includes(request.toolCall.name) &&
          ToolMessage.isInstance(result) &&
          result.text !== 'ไม่พบรายการนี้';

        if (changed) {
          this.events.emit('transactions.changed', userId);
        }

        return result;
      },
    });
  }
}
