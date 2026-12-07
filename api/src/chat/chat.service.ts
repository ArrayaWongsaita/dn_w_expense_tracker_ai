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

// The message a rejection puts in front of the model, so it does not try the
// same call again in the same turn.
const REJECTED_MESSAGE = 'ผู้ใช้ไม่อนุญาต อย่าเรียกซ้ำจนกว่าผู้ใช้จะขอใหม่';

// What one user is doing right now. The value is set before the first await of
// send, decide and reset, so two requests can never both start a run.
interface ChatRun {
  kind: 'send' | 'decide' | 'reset';
  // Set when kind is decide: a second tab deciding the same approval loses
  // with NO_PENDING_APPROVAL instead of CHAT_BUSY.
  approvalId?: string;
}

interface PendingApproval {
  // The interrupt id, or the task id when the graph left it out.
  id: string;
  actionRequests: { name: string; args: Record<string, unknown> }[];
}

interface ReadState {
  messages: ChatMessage[];
  approval: ChatApproval | null;
  pending: PendingApproval | null;
  busy: boolean;
}

// What the gateway forwards to the user's room.
export interface ChatEvents {
  state: [userId: string, state: ChatState];
  token: [userId: string, delta: string];
  error: [userId: string, code: 'AGENT_FAILED'];
  changed: [userId: string];
}

@Injectable()
export class ChatService {
  // The socket layer listens here; the service itself knows nothing of
  // Socket.IO.
  readonly events = new EventEmitter<ChatEvents>();

  private readonly logger = new Logger(ChatService.name);
  private readonly running = new Map<string, ChatRun>();
  private readonly tools: ReturnType<typeof createChatTools>;
  // Reads checkpoints only, so one instance is enough and its prompt is never
  // used.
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

    // Synchronous, before the first await: the lock is what makes one run per
    // user true, and what makes a second tab lose at once.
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

    // The checkpoint only has the new message once the stream starts, so show
    // it now and let the final state replace it.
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
      // Another tab is already applying this same approval.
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

    // The checkpoint is the only source of truth: an old approval id, or a
    // decision that arrived twice, finds nothing pending.
    if (!current.approval || current.approval.id !== input.approvalId) {
      this.running.delete(userId);
      return { ok: false, code: 'NO_PENDING_APPROVAL' };
    }

    if (input.decisions.length !== current.approval.actions.length) {
      this.running.delete(userId);
      return { ok: false, code: 'INVALID_INPUT' };
    }

    // The decision is being applied now; the card goes away until the result
    // comes back (or the same card, if the run failed before the resume).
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

      // A write may have happened even when the turn ended badly; the list is
      // refreshed either way.
      if (approved) {
        this.events.emit('changed', userId);
      }
    }
  }

  // Releases the lock first, so the state that follows says busy: false.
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

  // A read that failed is not the client's fault; the only honest answer among
  // the four codes is "not now".
  private unavailable(error: unknown): ChatAck {
    this.logFailure(error);

    return { ok: false, code: 'CHAT_BUSY' };
  }

  // Never the message text or the ticket: only enough to find the bug.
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

// The history the user sees: what they said and what the agent said, without
// tool calls, tool results or empty messages.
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

// The HITL middleware leaves one interrupt whose value is the HITLRequest.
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
