import { randomUUID } from 'node:crypto';
import { EventEmitter } from 'node:events';
import { Injectable, Logger } from '@nestjs/common';
import type { BaseMessage } from '@langchain/core/messages';
import type { HITLRequest, Decision } from 'langchain';
import { AppConfigService } from '../config/app-config.service.js';
import { toTransactionDto } from '../transaction/dto/transaction.dto.js';
import { TransactionService } from '../transaction/transaction.service.js';
import { ChatAgentRunner } from './chat-agent.js';
import { ChatCheckpointer } from './chat.checkpointer.js';
import { createChatTools } from './chat.tools.js';
import type {
  ChatAck,
  ChatApproval,
  ChatMessage,
  ChatState,
  ChatToolName,
} from './chat.types.js';
import type { ChatDecideDto } from './dto/chat-decide.dto.js';
import type { ChatSendDto } from './dto/chat-send.dto.js';

// ข้อความที่การปฏิเสธส่งให้ model เห็น เพื่อไม่ให้มันลองเรียกเดิมซ้ำใน
// turn เดียวกัน
const REJECTED_MESSAGE = 'ผู้ใช้ไม่อนุญาต อย่าเรียกซ้ำจนกว่าผู้ใช้จะขอใหม่';

// สิ่งที่ผู้ใช้หนึ่งคนกำลังทำอยู่ ตั้งค่าไว้ก่อน await ตัวแรกของ send, decide
// และ reset สอง request จึงเริ่ม run พร้อมกันไม่ได้
interface ChatRun {
  kind: 'send' | 'decide' | 'reset';
  // ตั้งเมื่อ kind เป็น decide: แท็บที่สองที่ตัดสิน approval เดียวกันจะแพ้
  // ด้วย NO_PENDING_APPROVAL แทนที่จะเป็น CHAT_BUSY
  approvalId?: string;
}

interface PendingApproval {
  // id ของ interrupt หรือ id ของ task เมื่อ graph ไม่ได้ใส่มา
  id: string;
  actionRequests: { name: string; args: Record<string, unknown> }[];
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
  private readonly tools: ReturnType<typeof createChatTools>;
  // อ่าน checkpoint เท่านั้น instance เดียวจึงพอ และ prompt ของมันไม่ถูกใช้
  private readerAgent: ChatAgentRunner | null = null;

  constructor(
    private readonly config: AppConfigService,
    private readonly checkpointer: ChatCheckpointer,
    private readonly transactionService: TransactionService,
  ) {
    this.tools = createChatTools(transactionService);
  }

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
      await this.checkpointer.saver.deleteThread(userId);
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
      await this.buildAgent(today).send(userId, text, (delta) => {
        this.events.emit('token', userId, delta);
      });
    } catch (error) {
      this.logFailure(error);
      this.events.emit('error', userId, 'AGENT_FAILED');
    } finally {
      await this.finishRun(userId);
    }
  }

  private async runDecide(
    userId: string,
    decisions: ChatDecideDto['decisions'],
    today: string,
  ): Promise<void> {
    const approved = decisions.includes('approve');

    try {
      await this.buildAgent(today).resume(
        userId,
        toDecisions(decisions),
        (delta) => {
          this.events.emit('token', userId, delta);
        },
      );
    } catch (error) {
      this.logFailure(error);
      this.events.emit('error', userId, 'AGENT_FAILED');
    } finally {
      await this.finishRun(userId);

      // การเขียนอาจเกิดขึ้นแล้วแม้ turn จะจบไม่ดี ยังไงก็ต้องรีเฟรชรายการ
      if (approved) {
        this.events.emit('changed', userId);
      }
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
    const snapshot = await this.reader().getState(userId);
    const messages = toChatMessages(
      (snapshot.values as { messages?: BaseMessage[] }).messages,
    );
    const pending = findPendingApproval(snapshot.tasks);

    return {
      messages,
      approval: pending ? await this.toApproval(userId, pending) : null,
      pending,
      busy: this.running.has(userId),
    };
  }

  private async toApproval(
    userId: string,
    pending: PendingApproval,
  ): Promise<ChatApproval> {
    const actions = await Promise.all(
      pending.actionRequests.map(async (request) => ({
        tool: request.name as ChatToolName,
        args: request.args,
        current: await this.currentTransaction(userId, request),
      })),
    );

    return { id: pending.id, actions };
  }

  private async currentTransaction(
    userId: string,
    request: PendingApproval['actionRequests'][number],
  ) {
    if (
      request.name !== 'update_transaction' &&
      request.name !== 'delete_transaction'
    ) {
      return null;
    }

    const id = request.args.id;

    if (typeof id !== 'string') {
      return null;
    }

    const found = await this.transactionService.findById(userId, id);

    return found ? toTransactionDto(found) : null;
  }

  private buildAgent(today: string): ChatAgentRunner {
    return new ChatAgentRunner({
      config: this.config,
      tools: this.tools,
      checkpointer: this.checkpointer.saver,
      today,
    });
  }

  private reader(): ChatAgentRunner {
    this.readerAgent ??= this.buildAgent('');

    return this.readerAgent;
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

function toDecisions(decisions: ChatDecideDto['decisions']): Decision[] {
  return decisions.map((decision) =>
    decision === 'approve'
      ? { type: 'approve' }
      : { type: 'reject', message: REJECTED_MESSAGE },
  );
}

// ประวัติที่ผู้ใช้เห็น: สิ่งที่ผู้ใช้พูดและสิ่งที่ agent พูด โดยไม่มี tool call
// tool result หรือข้อความว่าง
function toChatMessages(messages: BaseMessage[] | undefined): ChatMessage[] {
  if (!messages) {
    return [];
  }

  const result: ChatMessage[] = [];

  messages.forEach((message, index) => {
    const role =
      message.type === 'human'
        ? 'user'
        : message.type === 'ai'
          ? 'assistant'
          : null;

    if (!role || !message.text.trim()) {
      return;
    }

    result.push({
      id: message.id ?? `${role}-${index}`,
      role,
      text: message.text,
    });
  });

  return result;
}

// middleware HITL ทิ้ง interrupt ไว้หนึ่งตัว ซึ่ง value ของมันคือ HITLRequest
function findPendingApproval(
  tasks: { id: string; interrupts: { id?: string; value?: unknown }[] }[],
): PendingApproval | null {
  for (const task of tasks) {
    for (const interrupt of task.interrupts) {
      if (isHitlRequest(interrupt.value)) {
        return {
          id: interrupt.id ?? task.id,
          actionRequests: interrupt.value.actionRequests,
        };
      }
    }
  }

  return null;
}

function isHitlRequest(value: unknown): value is HITLRequest {
  return (
    typeof value === 'object' &&
    value !== null &&
    Array.isArray((value as { actionRequests?: unknown }).actionRequests)
  );
}
