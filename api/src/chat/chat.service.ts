import { randomUUID } from 'node:crypto';
import { EventEmitter } from 'node:events';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { toTransactionDto } from '../transaction/dto/transaction.dto.js';
import { TransactionService } from '../transaction/transaction.service.js';
import { ChatEngine } from './agent/chat-engine.js';
import type {
  ChatEngineContract,
  PendingApproval,
} from './agent/chat-engine.contract.js';
import type {
  ChatAck,
  ChatApproval,
  ChatMessage,
  ChatState,
  ChatToolName,
} from './chat.types.js';
import type { ChatDecideDto } from './dto/chat-decide.dto.js';
import type { ChatSendDto } from './dto/chat-send.dto.js';

// สิ่งที่ผู้ใช้หนึ่งคนกำลังทำอยู่ ตั้งค่าไว้ก่อน await ตัวแรกของ send, decide
// และ reset สอง request จึงเริ่ม run พร้อมกันไม่ได้
interface ChatRun {
  kind: 'send' | 'decide' | 'reset';
  // ตั้งเมื่อ kind เป็น decide: แท็บที่สองที่ตัดสิน approval เดียวกันจะแพ้
  // ด้วย NO_PENDING_APPROVAL แทนที่จะเป็น CHAT_BUSY
  approvalId?: string;
}

interface ReadState {
  messages: ChatMessage[];
  approval: ChatApproval | null;
  pending: PendingApproval | null;
  busy: boolean;
}

// สิ่งที่ gateway ส่งต่อไปยัง room ของผู้ใช้
export interface ChatEvents {
  state: [userId: string, state: ChatState];
  token: [userId: string, delta: string];
  error: [userId: string, code: 'AGENT_FAILED'];
  changed: [userId: string];
}

@Injectable()
export class ChatService {
  // ชั้น socket มาฟังที่นี่ ส่วน service เองไม่รู้จัก Socket.IO เลย
  readonly events = new EventEmitter<ChatEvents>();

  private readonly logger = new Logger(ChatService.name);
  private readonly running = new Map<string, ChatRun>();

  constructor(
    // คุยกับ agent ผ่าน contract เท่านั้น ระบบจึงไม่รู้ว่าข้างในเป็น LangChain
    @Inject(ChatEngine) private readonly engine: ChatEngineContract,
    private readonly transactionService: TransactionService,
  ) {}

  async send(userId: string, input: ChatSendDto): Promise<ChatAck> {
    if (this.running.has(userId)) {
      return { ok: false, code: 'CHAT_BUSY' };
    }

    // ทำแบบ synchronous ก่อน await ตัวแรก: lock คือสิ่งที่ทำให้หนึ่ง run
    // ต่อผู้ใช้เป็นจริง และทำให้แท็บที่สองแพ้ทันที
    this.running.set(userId, { kind: 'send' });

    let current: ReadState;

    try {
      current = await this.readState(userId);
    } catch (error) {
      this.running.delete(userId);
      return this.unavailable(error);
    }

    if (current.pending) {
      this.running.delete(userId);
      return { ok: false, code: 'APPROVAL_PENDING' };
    }

    // checkpoint มีข้อความใหม่ก็ต่อเมื่อ stream เริ่มแล้ว จึงแสดงตอนนี้ก่อน
    // แล้วให้ state สุดท้ายมาแทนที่
    this.events.emit('state', userId, {
      messages: [
        ...current.messages,
        { id: randomUUID(), role: 'user', text: input.text },
      ],
      approval: null,
      busy: true,
    });

    void this.runSend(userId, input.text, input.today).catch((error) => {
      this.logFailure(error);
    });

    return { ok: true };
  }

  async decide(userId: string, input: ChatDecideDto): Promise<ChatAck> {
    const running = this.running.get(userId);

    if (running) {
      // แท็บอื่นกำลังดำเนินการ approval เดียวกันนี้อยู่แล้ว
      if (
        running.kind === 'decide' &&
        running.approvalId === input.approvalId
      ) {
        return { ok: false, code: 'NO_PENDING_APPROVAL' };
      }

      return { ok: false, code: 'CHAT_BUSY' };
    }

    this.running.set(userId, {
      kind: 'decide',
      approvalId: input.approvalId,
    });

    let current: ReadState;

    try {
      current = await this.readState(userId);
    } catch (error) {
      this.running.delete(userId);
      return this.unavailable(error);
    }

    // checkpoint เป็นแหล่งความจริงเดียว: approval id เก่า หรือ decision
    // ที่มาสองครั้ง จะไม่พบอะไรค้างอยู่
    if (!current.approval || current.approval.id !== input.approvalId) {
      this.running.delete(userId);
      return { ok: false, code: 'NO_PENDING_APPROVAL' };
    }

    if (input.decisions.length !== current.approval.actions.length) {
      this.running.delete(userId);
      return { ok: false, code: 'INVALID_INPUT' };
    }

    // กำลังใช้ decision อยู่ การ์ดจึงหายไปจนกว่าผลจะกลับมา (หรือการ์ดเดิม
    // ถ้า run ล้มเหลวก่อนจะ resume)
    this.events.emit('state', userId, {
      messages: current.messages,
      approval: null,
      busy: true,
    });

    void this.runDecide(userId, input.decisions, input.today).catch((error) => {
      this.logFailure(error);
    });

    return { ok: true };
  }

  async reset(userId: string): Promise<ChatAck> {
    if (this.running.has(userId)) {
      return { ok: false, code: 'CHAT_BUSY' };
    }

    this.running.set(userId, { kind: 'reset' });

    try {
      await this.engine.reset(userId);
      this.events.emit('state', userId, {
        messages: [],
        approval: null,
        busy: false,
      });

      return { ok: true };
    } catch (error) {
      return this.unavailable(error);
    } finally {
      this.running.delete(userId);
    }
  }

  async sync(userId: string): Promise<ChatAck> {
    const { messages, approval, busy } = await this.readState(userId);

    this.events.emit('state', userId, { messages, approval, busy });

    return { ok: true };
  }

  private async runSend(
    userId: string,
    text: string,
    today: string,
  ): Promise<void> {
    try {
      await this.engine.reply(userId, text, today, (delta) => {
        this.events.emit('token', userId, delta);
      });
    } catch (error) {
      this.logFailure(error);
      this.events.emit('error', userId, 'AGENT_FAILED');
    } finally {
      await this.finishRun(userId);
      this.events.emit('changed', userId);
    }
  }

  private async runDecide(
    userId: string,
    decisions: ChatDecideDto['decisions'],
    today: string,
  ): Promise<void> {
    try {
      await this.engine.resume(userId, decisions, today, (delta) => {
        this.events.emit('token', userId, delta);
      });
    } catch (error) {
      this.logFailure(error);
      this.events.emit('error', userId, 'AGENT_FAILED');
    } finally {
      await this.finishRun(userId);
      this.events.emit('changed', userId);
    }
  }

  // ปล่อย lock ก่อน เพื่อให้ state ที่ตามมาบอกว่า busy: false
  private async finishRun(userId: string): Promise<void> {
    this.running.delete(userId);

    try {
      const { messages, approval } = await this.readState(userId);
      this.events.emit('state', userId, { messages, approval, busy: false });
    } catch (error) {
      this.logFailure(error);
    }
  }

  private async readState(userId: string): Promise<ReadState> {
    const messages = await this.engine.history(userId);
    const pending = await this.engine.pendingApproval(userId);

    return {
      messages,
      approval: pending ? await this.toApproval(userId, pending) : null,
      pending,
      busy: this.running.has(userId),
    };
  }

  // ระบบเป็นคนเติมรายการเดิมให้การ์ด agent จึงไม่ต้องส่งมาเอง
  private async toApproval(
    userId: string,
    pending: PendingApproval,
  ): Promise<ChatApproval> {
    const actions = await Promise.all(
      pending.actions.map(async (action) => ({
        tool: action.tool as ChatToolName,
        args: action.args,
        current: await this.currentTransaction(userId, action),
      })),
    );

    return { id: pending.id, actions };
  }

  private async currentTransaction(
    userId: string,
    action: PendingApproval['actions'][number],
  ) {
    if (
      action.tool !== 'update_transaction' &&
      action.tool !== 'delete_transaction'
    ) {
      return null;
    }

    const id = action.args.id;

    if (typeof id !== 'string') {
      return null;
    }

    const found = await this.transactionService.findById(userId, id);

    return found ? toTransactionDto(found) : null;
  }

  // การอ่านที่ล้มเหลวไม่ใช่ความผิดของ client คำตอบเดียวที่ตรงไปตรงมาใน
  // บรรดา code ทั้งสี่คือ "ยังไม่ใช่ตอนนี้"
  private unavailable(error: unknown): ChatAck {
    this.logFailure(error);

    return { ok: false, code: 'CHAT_BUSY' };
  }

  // ไม่มีข้อความหรือ ticket เด็ดขาด แค่พอให้หา bug ได้
  private logFailure(error: unknown): void {
    const name = error instanceof Error ? error.name : typeof error;
    this.logger.error(`chat turn failed (${name})`);
  }
}
