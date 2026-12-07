import { Injectable } from '@nestjs/common';
import { AppConfigService } from '../../config/app-config.service.js';
import { TransactionService } from '../../transaction/transaction.service.js';
import type { ChatMessage } from '../chat.types.js';
import type {
  ApprovalDecision,
  ChatEngineContract,
  PendingApproval,
} from './chat-engine.contract.js';
import { InMemoryHistory } from './chat-history.js';

@Injectable()
export class ChatEngine implements ChatEngineContract {
  // ประวัติชั่วคราวของ starter; พาร์ท 4 จะย้ายไปเก็บใน checkpoint
  private readonly historyStore = new InMemoryHistory();

  // ---------- พาร์ท 4 ข้อ 2: ผูกประวัติกับผู้ใช้ผ่าน checkpoint ----------
  // ผลที่ต้องได้: engine มี checkpointer ตัวเดียวที่สร้างจาก memory.ts และ
  // ใช้ userId เป็น thread_id ของทุก run
  // แนวทาง: import createCheckpointer, ประกาศ field, สร้างใน constructor,
  // ส่งให้ buildAgent และใส่ configurable.thread_id ตอนเรียก stream/getState
  // ลบการเก็บข้อความลง InMemoryHistory ใน reply ออกด้วย (lesson 21, 22)
  // 👉 เขียนโค้ดตรงนี้

  // ---------- พาร์ท 5 ข้อ 2: เปิดและปิด checkpointer ตามอายุของ API ----------
  // ผลที่ต้องได้: ตอนเริ่ม API สร้างตาราง checkpoint และตอนปิด API
  // ปิดการเชื่อมต่อให้เรียบร้อย
  // แนวทาง: implements OnModuleInit, OnModuleDestroy แล้วเรียก setup ตอนเริ่ม
  // กับ end ตอนปิดผ่าน checkpointer (lesson 23, 24)
  // 👉 เขียนโค้ดตรงนี้

  constructor(
    private readonly config: AppConfigService,
    private readonly transactionService: TransactionService,
  ) {}

  async reply(
    userId: string,
    text: string,
    today: string,
    onToken: (delta: string) => void,
  ): Promise<void> {
    this.historyStore.add(userId, 'user', text);

    // ---------- พาร์ท 1 ข้อ 2: ให้ reply ใช้ model จริง ----------
    // ผลที่ต้องได้: ข้อความตอบกลับมาจาก model แทนข้อความ starter ด้านล่าง
    // แนวทาง: import createModel จาก model.ts, สร้าง model ด้วย this.config,
    // เรียกเมธอด invoke กับข้อความของผู้ใช้ แล้วใช้ text ของ response เป็น
    // คำตอบ (lesson 08, 11)
    // 👉 เขียนโค้ดตรงนี้

    // ---------- พาร์ท 2 ข้อ 1: ให้คำตอบทยอยขึ้น ----------
    // ผลที่ต้องได้: ผู้ใช้เห็นข้อความทีละส่วน ไม่รอจนจบ
    // แนวทาง: เปลี่ยน invoke เป็นเมธอด stream ของ model แล้วเรียก onToken
    // ด้วย text ของทุก chunk พร้อมต่อข้อความให้ครบ (lesson 15)
    // 👉 เขียนโค้ดตรงนี้

    // ---------- พาร์ท 3 ข้อ 3: ให้ reply ใช้ agent ----------
    // ผลที่ต้องได้: คำตอบมาจาก agent ที่มี system prompt และวันที่ และส่ง
    // เฉพาะ token ที่มาจาก node model_request
    // แนวทาง: เรียกเมธอด stream ของ agent จาก buildAgent(today) แทน
    // model.stream แล้วตรวจ metadata.langgraph_node ของแต่ละ chunk
    // (lesson 17, 20)
    // 👉 เขียนโค้ดตรงนี้

    const answer = `ยังไม่ได้ต่อ AI — คุณพิมพ์ว่า ${text}`;

    this.historyStore.add(userId, 'assistant', answer);
    onToken(answer);
  }

  // ---------- พาร์ท 4 ข้อ 3: อ่านประวัติจาก checkpoint ----------
  // ผลที่ต้องได้: history คืนข้อความของผู้ใช้และ assistant จาก state ของ graph
  // โดยไม่มี tool call และไม่ใช้ InMemoryHistory อีก
  // แนวทาง: อ่าน messages จาก values ของ snapshot แล้วแปลงด้วย toChatMessages
  // (lesson 21, 22)
  // 👉 เขียนโค้ดตรงนี้
  async history(userId: string): Promise<ChatMessage[]> {
    return this.historyStore.list(userId);
  }

  // ---------- พาร์ท 9 ข้อ 2: อ่านคำขอที่รออนุญาต ----------
  // ผลที่ต้องได้: pendingApproval คืน id ของ interrupt กับ actions ที่รออยู่
  // โดยแต่ละ action มี tool กับ args หรือคืน null เมื่อไม่มี
  // แนวทาง: อ่าน state ของ graph แล้วหา interrupt ที่ค่าเป็น HITLRequest
  // ซึ่งมี actionRequests (lesson 29)
  // 👉 เขียนโค้ดตรงนี้
  async pendingApproval(_userId: string): Promise<PendingApproval | null> {
    return null;
  }

  // ---------- พาร์ท 10 ข้อ 1: ทำต่อหลังผู้ใช้ตัดสินใจ ----------
  // ผลที่ต้องได้: resume ทำงานต่อจาก interrupt ด้วย decision ตามลำดับ
  // approve ส่งต่อให้ tool ทำงาน ส่วน reject ต้องมีข้อความบอก model ว่า
  // ผู้ใช้ไม่อนุญาต และ stream คำตอบกลับเหมือน reply
  // แนวทาง: ใช้ Command ของ LangGraph ส่ง decisions ทาง resume แล้วเรียก
  // เมธอด stream ของ agent โดยแปลง approve/reject เป็น Decision ของ LangChain
  // (lesson 35, 36)
  // 👉 เขียนโค้ดตรงนี้
  async resume(
    _userId: string,
    _decisions: ApprovalDecision[],
    _today: string,
    _onToken: (delta: string) => void,
  ): Promise<void> {
    throw new Error('ยังทำต่อหลังอนุญาตไม่ได้ — พาร์ท 10 จะทำให้ปุ่มทำงาน');
  }

  // ---------- พาร์ท 4 ข้อ 4: เริ่มแชทใหม่ ----------
  // ผลที่ต้องได้: reset ลบประวัติและคำขอที่ค้างของผู้ใช้นี้ทั้งหมด
  // แนวทาง: ใช้เมธอด deleteThread ของ checkpointer กับ userId (lesson 24)
  // 👉 เขียนโค้ดตรงนี้
  async reset(userId: string): Promise<void> {
    this.historyStore.clear(userId);
  }

  // ---------- พาร์ท 3 ข้อ 2: สร้าง agent ----------
  // ผลที่ต้องได้: buildAgent(today) คืน agent ที่ใช้ model และ systemPrompt
  // ของวันนั้น สร้างใหม่ทุก turn เพราะ prompt มีวันที่
  // แนวทาง: ใช้ createAgent กับ model จาก createModel ของ this.config และ
  // systemPrompt ของ today (lesson 17, 20)
  // 👉 เขียนโค้ดตรงนี้

  // ---------- พาร์ท 6 ข้อ 4: ให้ tool รู้จักผู้ใช้ ----------
  // ผลที่ต้องได้: agent ใช้ chatContextSchema และทุก run ส่ง context ที่มี
  // userId ไปให้ tool
  // แนวทาง: ใส่ contextSchema ตอนสร้าง agent และใส่ context ตอนเรียก stream
  // (lesson 14, 25, 33)
  // 👉 เขียนโค้ดตรงนี้

  // ---------- พาร์ท 9 ข้อ 3: ใส่ middleware ให้ agent ----------
  // ผลที่ต้องได้: agent หยุดขออนุญาตก่อน tool ที่เขียนข้อมูล
  // แนวทาง: import createMiddleware แล้วใส่ middleware ใน createAgent
  // (lesson 29)
  // 👉 เขียนโค้ดตรงนี้
}
