import type { Decision } from 'langchain';
import { HumanMessage } from '@langchain/core/messages';
import type { StateSnapshot, StreamMode } from '@langchain/langgraph';
import { Command } from '@langchain/langgraph';
import type { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres';
import { ChatOpenAI } from '@langchain/openai';
import {
  createAgent,
  humanInTheLoopMiddleware,
  modelCallLimitMiddleware,
} from 'langchain';
import type { AppConfigService } from '../config/app-config.service.js';
import { chatContextSchema, type createChatTools } from './chat.tools.js';

// turn หยุดที่นี่ แทนที่จะวนไม่จบเมื่อ model สับสน
const MAX_MODEL_CALLS = 8;

// token มาจาก model node เท่านั้น ส่วน "updates" ติดมาด้วยเพื่อให้ขั้นตอน
// ของ run มาเรียงตามลำดับ และ loop จะข้ามมันไป
const STREAM_MODES: StreamMode[] = ['messages', 'updates'];

export interface ChatAgentOptions {
  config: AppConfigService;
  tools: ReturnType<typeof createChatTools>;
  checkpointer: PostgresSaver;
  // วันตามเวลาท้องถิ่นของเบราว์เซอร์ ใส่ใน prompt เพราะ model ไม่มีนาฬิกา
  today: string;
}

export type TokenHandler = (delta: string) => void;

// หนึ่ง agent ต่อหนึ่ง turn วันที่ต้องอยู่ใน system prompt จึงสร้าง graph ใหม่
// ทุก turn มีเพียง tools และ checkpointer ที่ใช้ร่วมกัน
// thread_id คือ id ของผู้ใช้ ซึ่งผู้เรียกเป็นคนตั้ง
export class ChatAgentRunner {
  private readonly agent;

  constructor({ config, tools, checkpointer, today }: ChatAgentOptions) {
    this.agent = createAgent({
      model: new ChatOpenAI({
        model: config.llm.model,
        apiKey: config.llm.apiKey,
        configuration: { baseURL: config.llm.baseUrl },
        temperature: 0,
        // endpoint ที่ต่อไม่ติดต้องพังเร็ว: คำขอหนึ่งครั้งหมดเวลาใน 60 วินาที
        // และลองใหม่ได้ไม่เกินสองครั้ง
        maxRetries: 2,
        timeout: 60_000,
      }),
      tools,
      systemPrompt: systemPrompt(today),
      contextSchema: chatContextSchema,
      middleware: [
        modelCallLimitMiddleware({
          runLimit: MAX_MODEL_CALLS,
          exitBehavior: 'end',
        }),
        humanInTheLoopMiddleware({
          interruptOn: {
            create_transaction: {
              allowedDecisions: ['approve', 'reject'],
              description: 'ต้องอนุมัติก่อนเพิ่มรายการ',
            },
            update_transaction: {
              allowedDecisions: ['approve', 'reject'],
              description: 'ต้องอนุมัติก่อนแก้รายการ',
            },
            delete_transaction: {
              allowedDecisions: ['approve', 'reject'],
              description: 'ต้องอนุมัติก่อนลบรายการ',
            },
          },
        }),
      ],
      checkpointer,
    });
  }

  async send(
    userId: string,
    text: string,
    onToken: TokenHandler,
  ): Promise<void> {
    const stream = await this.agent.stream(
      { messages: [new HumanMessage(text)] },
      this.config(userId),
    );

    for await (const [mode, payload] of stream) {
      if (mode !== 'messages') {
        continue;
      }

      const [chunk, metadata] = payload;

      if (metadata.langgraph_node === 'model_request' && chunk.text) {
        onToken(chunk.text);
      }
    }
  }

  // ใช้ decision ตามลำดับที่ action ถูกแสดง
  async resume(
    userId: string,
    decisions: Decision[],
    onToken: TokenHandler,
  ): Promise<void> {
    const stream = await this.agent.stream(
      new Command({ resume: { decisions } }),
      this.config(userId),
    );

    for await (const [mode, payload] of stream) {
      if (mode !== 'messages') {
        continue;
      }

      const [chunk, metadata] = payload;

      if (metadata.langgraph_node === 'model_request' && chunk.text) {
        onToken(chunk.text);
      }
    }
  }

  // checkpoint เป็นแหล่งความจริงเดียวสำหรับประวัติ และสำหรับ approval
  // ที่อาจกำลังรออยู่
  getState(userId: string): Promise<StateSnapshot> {
    return this.agent.graph.getState({
      configurable: { thread_id: userId },
    });
  }

  private config(userId: string) {
    return {
      configurable: { thread_id: userId },
      context: { userId },
      streamMode: STREAM_MODES,
    };
  }
}

// การ์ดอนุมัติคือขั้นยืนยัน: ถ้า model ถามเป็นข้อความก่อน turn จะจบโดยไม่มี
// action ค้างอยู่ และผู้ใช้จะไม่เห็นการ์ดเลย
function systemPrompt(today: string): string {
  return `คุณเป็นผู้ช่วยจดรายรับรายจ่ายของแอป Expense Tracker
ตอบเป็นภาษาไทย สั้น กระชับ เป็นข้อความธรรมดา ไม่ใช้ markdown
วันนี้คือ ${today} ใช้ค่านี้เมื่อผู้ใช้ไม่ระบุวันที่
เมื่อผู้ใช้บอกรายรับรายจ่าย เช่น "กาแฟ 65 บาท" หรือสั่งเพิ่ม แก้ ลบ ให้เรียก tool ทันที ห้ามถามยืนยันเป็นข้อความ เพราะแอปจะแสดงปุ่มอนุญาตให้ผู้ใช้เองก่อน tool ทำงานจริง
ถ้ามีหลายรายการในข้อความเดียว ให้เรียก tool ให้ครบทุกรายการในครั้งเดียว
เลือกหมวดหมู่ที่เหมาะให้เอง ถามกลับเฉพาะเมื่อไม่รู้จำนวนเงิน หรือไม่รู้ว่าผู้ใช้หมายถึงรายการไหน
ก่อนตอบเรื่องยอดหรือรายการ ให้เรียก list_transactions หรือ summarize_transactions
ก่อนแก้หรือลบ ต้องหา id ด้วย list_transactions ห้ามเดา id
ถ้า tool คืนข้อความผิดพลาด ให้บอกผู้ใช้ตามนั้น
อย่าบอกว่าบันทึก แก้ หรือลบสำเร็จ ถ้าผลลัพธ์จาก tool ไม่ได้บอกเช่นนั้น`;
}
