// The Socket.IO contract of docs/superpowers/specs/2026-12-07-expense-chat-agent-design.md.
// The web declares its own shapes instead of importing them from the API repo.

import type { Transaction } from '@/features/transaction/types';

export type ChatStatus = 'idle' | 'connecting' | 'connected' | 'error';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

// The three tools that need the user's approval.
export type ChatWriteTool =
  'create_transaction' | 'update_transaction' | 'delete_transaction';

// A write the agent wants to make. `current` is the row as it is now, for
// update and delete; null when the API found no such row for this user (an id
// of someone else, or a row that was already deleted).
export interface ChatAction {
  tool: ChatWriteTool;
  args: Record<string, unknown>;
  current: Transaction | null;
}

// Approval actions arrive in the order the agent asked for them, and the
// decisions of chat:decide follow that same order.
export interface ChatApproval {
  id: string;
  actions: ChatAction[];
}

// Sent whole after each round: the web replaces its copy instead of patching it.
export interface ChatState {
  messages: ChatMessage[];
  approval: ChatApproval | null;
  busy: boolean;
}

export type ChatDecision = 'approve' | 'reject';

export type ChatAckCode =
  'INVALID_INPUT' | 'CHAT_BUSY' | 'APPROVAL_PENDING' | 'NO_PENDING_APPROVAL';

export type ChatAck = { ok: true } | { ok: false; code: ChatAckCode };

// Events the browser emits. The last parameter is the acknowledgement, which
// socket.io-client strips from the call and hands back through emitWithAck().
export interface ChatClientEvents {
  'chat:sync': (ack: (result: ChatAck) => void) => void;
  'chat:send': (
    payload: { text: string; today: string },
    ack: (result: ChatAck) => void,
  ) => void;
  'chat:decide': (
    payload: { approvalId: string; decisions: ChatDecision[]; today: string },
    ack: (result: ChatAck) => void,
  ) => void;
  'chat:reset': (ack: (result: ChatAck) => void) => void;
}

// Events the API sends to every tab of the user.
export interface ChatServerEvents {
  'chat:state': (state: ChatState) => void;
  'chat:token': (payload: { delta: string }) => void;
  'chat:error': (payload: { code: 'AGENT_FAILED' }) => void;
  'transactions:changed': () => void;
}

export type GetChatTicketActionResult =
  { ok: true; ticket: string } | { ok: false; formError: string };
