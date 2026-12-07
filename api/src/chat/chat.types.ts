import type { TransactionDto } from '../transaction/dto/transaction.dto.js';

// What a chat ticket carries: which user asked for it, and when the session it
// was issued from ends. The socket closes at that instant.
export interface ChatTicketClaims {
  userId: string;
  sessionExpiresAt: number;
}

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  text: string;
}

// The three tools that need approval; the rest only read.
export type ChatToolName =
  'create_transaction' | 'update_transaction' | 'delete_transaction';

export interface ChatApprovalAction {
  tool: ChatToolName;
  args: Record<string, unknown>;
  // The row as it is now, for update and delete; null when it isn't there or
  // the action creates a new one.
  current: TransactionDto | null;
}

export interface ChatApproval {
  // The interrupt id from the checkpoint: the only thing a decision names.
  id: string;
  actions: ChatApprovalAction[];
}

export interface ChatState {
  messages: ChatMessage[];
  approval: ChatApproval | null;
  busy: boolean;
}

export type ChatErrorCode = 'AGENT_FAILED';

export type ChatAckCode =
  'INVALID_INPUT' | 'CHAT_BUSY' | 'APPROVAL_PENDING' | 'NO_PENDING_APPROVAL';

export type ChatAck = { ok: true } | { ok: false; code: ChatAckCode };
