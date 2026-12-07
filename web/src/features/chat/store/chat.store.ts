'use client';

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { getChatTicketAction } from '../actions/get-chat-ticket.action';
import type {
  ChatAck,
  ChatApproval,
  ChatClientEvents,
  ChatDecision,
  ChatMessage,
  ChatServerEvents,
  ChatStatus,
} from '../types';

// The browser connects the socket itself, so it has to know where the socket
// is. This is the documented exception to the BFF rule in docs/conventions.md;
// everything else still goes through the Next.js server.
const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL;

// The API acknowledges as soon as it accepts a request, so an ack that never
// arrives means the socket dropped mid-emit. Without this the input would stay
// disabled with nothing to retry.
const ACK_TIMEOUT_MS = 10_000;

// 1–2000 characters is the API's rule (it is the source of truth); checking here
// only spares a round trip for a message that cannot work.
const MAX_TEXT_LENGTH = 2000;

const TEXT_TOO_LONG = 'ข้อความยาวเกิน 2000 ตัวอักษร';
const CHAT_BUSY = 'กำลังตอบอยู่ รอสักครู่แล้วลองใหม่';
const APPROVAL_PENDING = 'ต้องตอบคำขอที่ค้างอยู่ก่อน';
const NO_PENDING_APPROVAL = 'คำขอนี้ถูกตัดสินใจไปแล้ว';
const UNKNOWN_ERROR = 'ทำรายการไม่สำเร็จ กรุณาลองใหม่อีกครั้ง';
const CONNECTION_ERROR = 'เชื่อมต่อแชทไม่ได้ กรุณาลองใหม่อีกครั้ง';
const SESSION_EXPIRED = 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่';
const AGENT_FAILED = 'ผู้ช่วยตอบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง';

// Keyed by the ack codes of the spec; a code a newer API adds falls back to the
// generic message instead of showing nothing.
const ACK_MESSAGES: Record<string, string> = {
  INVALID_INPUT: 'ข้อความไม่ถูกต้อง',
  CHAT_BUSY,
  APPROVAL_PENDING,
  NO_PENDING_APPROVAL,
};

export interface ChatStoreState {
  status: ChatStatus;
  messages: ChatMessage[];
  approval: ChatApproval | null;
  busy: boolean;
  // The answer as it streams in. chat:state replaces it at the end of the round.
  streaming: string;
  error: string | null;
  // Bumped by transactions:changed, so the page knows to refresh its data.
  dataVersion: number;
  // Bumped by every chat:state, so a card can tell a new picture from the one it
  // answered. Its own approval id doesn't change when a decision is lost.
  stateVersion: number;
}

interface ChatStoreActions {
  connect: () => void;
  disconnect: () => void;
  // Resolves false when the API refused the message, so the caller keeps it.
  send: (text: string) => Promise<boolean>;
  // Resolves false when the API refused the decision or never answered, so the
  // card can offer its buttons again.
  decide: (decisions: ChatDecision[]) => Promise<boolean>;
  reset: () => Promise<void>;
}

export type ChatStore = ChatStoreState & ChatStoreActions;

type ChatSocket = Socket<ChatServerEvents, ChatClientEvents>;

const INITIAL_STATE: ChatStoreState = {
  status: 'idle',
  messages: [],
  approval: null,
  busy: false,
  streaming: '',
  error: null,
  dataVersion: 0,
  stateVersion: 0,
};

// The socket is not state React renders, so it lives beside the store: a
// re-render can never replace or drop it. It is created in connect(), which only
// runs in an effect, never while rendering on the server.
let socket: ChatSocket | null = null;
// Set by disconnect(), so the listeners' own cleanup doesn't fight a caller that
// is deliberately closing the socket (logout, leaving the page).
let stopped = false;
// One reconnect after the API hangs up; reset on every successful connect.
let retried = false;
// Why the last ticket request failed, so connect_error can show that instead of
// a generic message.
let ticketError: string | null = null;

// Today for the agent, in the browser's own time zone. toISOString() would send
// the UTC date, which is the wrong day for part of every day here.
function localToday(): string {
  const now = new Date();
  const month = `${now.getMonth() + 1}`.padStart(2, '0');
  const day = `${now.getDate()}`.padStart(2, '0');

  return `${now.getFullYear()}-${month}-${day}`;
}

function closeSocket(): void {
  if (!socket) {
    return;
  }

  // Listeners first: disconnect() emits "disconnect", and a socket nobody owns
  // must not keep handlers that write to the store.
  socket.removeAllListeners();
  socket.disconnect();
  socket = null;
}

export const useChatStore = create<ChatStore>()((set, get) => {
  // Sends one event and waits for the API's answer. A socket that drops, or an
  // API that stays silent, rejects instead of leaving the input disabled.
  async function acknowledge(response: Promise<ChatAck>): Promise<boolean> {
    let result: ChatAck;

    try {
      result = await response;
    } catch (error) {
      console.error(
        'chat: no acknowledgement',
        error instanceof Error ? error.name : typeof error,
      );
      set({ error: CONNECTION_ERROR });
      return false;
    }

    if (result.ok) {
      // A refusal is only worth showing until the next command works.
      set({ error: null });
      return true;
    }

    set({ error: ACK_MESSAGES[result.code] ?? UNKNOWN_ERROR });
    return false;
  }

  // Every (re)connection starts from the API's copy: another tab may have run a
  // round while this one was away.
  function sync(): void {
    if (!socket) {
      return;
    }

    void acknowledge(socket.emitWithAck('chat:sync'));
  }

  return {
    ...INITIAL_STATE,

    connect() {
      // Already connecting or connected: React 19 runs mount effects twice in
      // development, and the panel can remount.
      if (socket?.active) {
        return;
      }

      // A socket that was closed by the server or by us cannot be reused.
      closeSocket();

      if (!SOCKET_URL) {
        console.error(
          'NEXT_PUBLIC_SOCKET_URL is not set. Copy .env.example to .env.local.',
        );
        set({ status: 'error', error: CONNECTION_ERROR });
        return;
      }

      stopped = false;
      retried = false;
      ticketError = null;
      set({ status: 'connecting', error: null });

      const next = io(SOCKET_URL, {
        // The API is another origin: its HTTP polling handshake would need CORS,
        // a WebSocket upgrade does not.
        transports: ['websocket'],
        // An ack that never arrives rejects instead of hanging.
        ackTimeout: ACK_TIMEOUT_MS,
        // A function, so every attempt asks for its own short-lived ticket.
        // The access token stays in its httpOnly cookie.
        auth: (done) => {
          void (async () => {
            let result: Awaited<ReturnType<typeof getChatTicketAction>>;

            try {
              result = await getChatTicketAction();
            } catch (error) {
              // The Next.js server itself was unreachable.
              console.error(
                'chat: ticket request failed',
                error instanceof Error ? error.name : typeof error,
              );
              ticketError = CONNECTION_ERROR;
              done({});
              return;
            }

            if (!result.ok) {
              ticketError = result.formError;
              done({});
              return;
            }

            ticketError = null;
            done({ ticket: result.ticket });
          })();
        },
      }) as unknown as ChatSocket;

      socket = next;

      next.on('connect', () => {
        retried = false;
        set({ status: 'connected', error: null });
        sync();
      });

      next.on('disconnect', (reason) => {
        if (stopped) {
          return;
        }

        if (reason === 'io server disconnect') {
          // The API hung up, which means the session ended. The client never
          // retries this one, so retry it once with a fresh ticket; if that is
          // cut as well, the session really is over.
          if (retried) {
            set({ status: 'error', error: SESSION_EXPIRED });
            return;
          }

          retried = true;
          set({ status: 'connecting' });
          next.connect();
          return;
        }

        // A transport drop: socket.io reconnects by itself, with backoff.
        set({ status: 'connecting' });
      });

      next.on('connect_error', (error) => {
        // The handshake was refused (missing or expired ticket, wrong origin).
        // Socket.IO stops here, so the panel shows the state and the user can
        // ask for a new attempt.
        set({
          status: 'error',
          error:
            ticketError ??
            (error.message === 'UNAUTHENTICATED'
              ? SESSION_EXPIRED
              : CONNECTION_ERROR),
        });
      });

      next.on('chat:state', (state) => {
        // The API sends the whole picture after each round, so a half-streamed
        // answer is dropped here instead of being patched together.
        set((current) => ({
          messages: state.messages,
          approval: state.approval,
          busy: state.busy,
          streaming: '',
          stateVersion: current.stateVersion + 1,
        }));
      });

      next.on('chat:token', ({ delta }) => {
        set((state) => ({ streaming: state.streaming + delta }));
      });

      next.on('chat:error', () => {
        set({ error: AGENT_FAILED });
      });

      next.on('transactions:changed', () => {
        set((state) => ({ dataVersion: state.dataVersion + 1 }));
      });
    },

    disconnect() {
      stopped = true;
      closeSocket();
      retried = false;
      ticketError = null;
      // dataVersion is only a counter the page compares against. Keeping it
      // means logging out doesn't make ChatConnection refresh a page the user is
      // already leaving.
      set({ ...INITIAL_STATE, dataVersion: get().dataVersion });
    },

    async send(text) {
      const message = text.trim();
      const current = socket;

      // The send button is disabled for empty text too; there is nothing to
      // report when a caller sends it anyway.
      if (message.length === 0) {
        return false;
      }

      if (message.length > MAX_TEXT_LENGTH) {
        set({ error: TEXT_TOO_LONG });
        return false;
      }

      if (!current || get().status !== 'connected') {
        set({ error: CONNECTION_ERROR });
        return false;
      }

      return acknowledge(
        current.emitWithAck('chat:send', {
          text: message,
          today: localToday(),
        }),
      );
    },

    async decide(decisions) {
      const current = socket;
      const approval = get().approval;

      if (!current || get().status !== 'connected') {
        set({ error: CONNECTION_ERROR });
        return false;
      }

      if (!approval) {
        // Decided in another tab, or this card is out of date.
        set({ error: NO_PENDING_APPROVAL });
        return false;
      }

      return acknowledge(
        current.emitWithAck('chat:decide', {
          approvalId: approval.id,
          decisions,
          today: localToday(),
        }),
      );
    },

    async reset() {
      const current = socket;

      if (!current || get().status !== 'connected') {
        set({ error: CONNECTION_ERROR });
        return;
      }

      // The API refuses this while it is answering, with CHAT_BUSY.
      await acknowledge(current.emitWithAck('chat:reset'));
    },
  };
});
