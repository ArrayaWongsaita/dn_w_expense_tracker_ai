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

// เบราว์เซอร์เป็นคนเชื่อมต่อ socket เอง จึงต้องรู้ว่ามันอยู่ที่ไหน นี่คือข้อยกเว้น
// ที่เขียนไว้ใน docs/conventions.md สำหรับกฎ BFF ส่วนอย่างอื่นยังผ่านเซิร์ฟเวอร์
// Next.js ทั้งหมด
const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL;

// API ตอบ ack ทันทีที่รับ request แล้ว ack ที่ไม่มาถึงจึงแปลว่า socket หลุดตอน
// กำลังส่ง ถ้าไม่มีค่านี้ ช่องพิมพ์จะค้างปิดอยู่โดยไม่มีอะไรให้ลองใหม่
const ACK_TIMEOUT_MS = 10_000;

// กฎ 1–2000 ตัวอักษรเป็นของ API (API เป็น source of truth) การตรวจตรงนี้แค่
// ประหยัดการวิ่งไปกลับหนึ่งรอบสำหรับข้อความที่ยังไงก็ใช้ไม่ได้
const MAX_TEXT_LENGTH = 2000;

const TEXT_TOO_LONG = 'ข้อความยาวเกิน 2000 ตัวอักษร';
const CHAT_BUSY = 'กำลังตอบอยู่ รอสักครู่แล้วลองใหม่';
const APPROVAL_PENDING = 'ต้องตอบคำขอที่ค้างอยู่ก่อน';
const NO_PENDING_APPROVAL = 'คำขอนี้ถูกตัดสินใจไปแล้ว';
const UNKNOWN_ERROR = 'ทำรายการไม่สำเร็จ กรุณาลองใหม่อีกครั้ง';
const CONNECTION_ERROR = 'เชื่อมต่อแชทไม่ได้ กรุณาลองใหม่อีกครั้ง';
const SESSION_EXPIRED = 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่';
const AGENT_FAILED = 'ผู้ช่วยตอบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง';

// ตั้ง key ตาม ack code ในสเปก ถ้า API เวอร์ชันใหม่เพิ่ม code มา ก็จะตกไปใช้
// ข้อความกลาง ๆ แทนที่จะไม่แสดงอะไรเลย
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
  // คำตอบที่ไหลเข้ามาทีละนิด chat:state จะแทนที่มันตอนจบรอบ
  streaming: string;
  error: string | null;
  // ถูกบวกเพิ่มโดย transactions:changed หน้าเว็บจึงรู้ว่าต้อง refresh ข้อมูล
  dataVersion: number;
  // ถูกบวกเพิ่มโดย chat:state ทุกครั้ง การ์ดจึงแยกภาพใหม่จากภาพที่มันตอบไปแล้ว
  // ได้ เพราะ approval id ของตัวมันเองไม่เปลี่ยนไปแม้คำตัดสินจะหลุดหาย
  stateVersion: number;
}

interface ChatStoreActions {
  connect: () => void;
  disconnect: () => void;
  // คืน false เมื่อ API ปฏิเสธข้อความ ผู้เรียกจึงเก็บข้อความนั้นไว้ได้
  send: (text: string) => Promise<boolean>;
  // คืน false เมื่อ API ปฏิเสธคำตัดสินหรือไม่ตอบมาเลย การ์ดจึงเปิดปุ่มให้กดใหม่ได้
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

// socket ไม่ใช่ state ที่ React render ตัวมันจึงอยู่ข้าง ๆ store: การ re-render
// ไม่มีทางแทนที่หรือทำมันหลุดหายได้ มันถูกสร้างใน connect() ซึ่งทำงานเฉพาะใน
// effect ไม่เคยทำงานตอน render บนเซิร์ฟเวอร์
let socket: ChatSocket | null = null;
// disconnect() เป็นตัวตั้งค่านี้ การล้าง listeners ของมันเองจึงไม่ไปขัดกับคนที่
// ตั้งใจปิด socket อยู่แล้ว (logout, ออกจากหน้า)
let stopped = false;
// ต่อใหม่หนึ่งครั้งหลัง API ตัดสาย และถูกรีเซ็ตทุกครั้งที่เชื่อมต่อสำเร็จ
let retried = false;
// สาเหตุที่การขอ ticket ครั้งล่าสุดล้มเหลว connect_error จึงแสดงอันนั้นแทน
// ข้อความกลาง ๆ
let ticketError: string | null = null;

// วันนี้สำหรับ agent ตาม time zone ของเบราว์เซอร์เอง toISOString() จะส่งวันที่
// ตาม UTC ซึ่งเป็นวันที่ผิดอยู่ช่วงหนึ่งของทุกวัน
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

  // ล้าง listeners ก่อน เพราะ disconnect() จะ emit "disconnect" และ socket ที่
  // ไม่มีใครถืออยู่ต้องไม่เก็บ handler ที่เขียนลง store ไว้
  socket.removeAllListeners();
  socket.disconnect();
  socket = null;
}

export const useChatStore = create<ChatStore>()((set, get) => {
  // ส่ง event หนึ่งตัวแล้วรอคำตอบจาก API ถ้า socket หลุดหรือ API เงียบไป มันจะ
  // reject แทนที่จะปล่อยให้ช่องพิมพ์ค้างปิด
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
      // ข้อความปฏิเสธควรแสดงแค่จนกว่าคำสั่งถัดไปจะสำเร็จ
      set({ error: null });
      return true;
    }

    set({ error: ACK_MESSAGES[result.code] ?? UNKNOWN_ERROR });
    return false;
  }

  // ทุกครั้งที่ (ต่อ) เชื่อมต่อ เริ่มจากสำเนาของ API เพราะแท็บอื่นอาจคุยไปรอบหนึ่ง
  // แล้วตอนที่แท็บนี้หลุดไป
  function sync(): void {
    if (!socket) {
      return;
    }

    void acknowledge(socket.emitWithAck('chat:sync'));
  }

  return {
    ...INITIAL_STATE,

    connect() {
      // กำลังเชื่อมต่อหรือเชื่อมต่ออยู่แล้ว: React 19 รัน effect ตอน mount สองครั้ง
      // ในโหมด development และ panel ก็ remount ได้
      if (socket?.active) {
        return;
      }

      // socket ที่ถูกเซิร์ฟเวอร์หรือตัวเราเองปิดไปแล้วนำกลับมาใช้ซ้ำไม่ได้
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
        // API อยู่คนละ origin: handshake แบบ HTTP polling ต้องใช้ CORS ส่วนการ
        // upgrade เป็น WebSocket ไม่ต้อง
        transports: ['websocket'],
        // ack ที่ไม่มาถึงจะ reject แทนที่จะค้าง
        ackTimeout: ACK_TIMEOUT_MS,
        // เป็นฟังก์ชัน ทุกครั้งที่พยายามจึงขอ ticket อายุสั้นของตัวเอง ส่วน access
        // token ยังอยู่ใน cookie แบบ httpOnly
        auth: (done) => {
          void (async () => {
            let result: Awaited<ReturnType<typeof getChatTicketAction>>;

            try {
              result = await getChatTicketAction();
            } catch (error) {
              // ติดต่อเซิร์ฟเวอร์ Next.js เองไม่ได้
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
          // API ตัดสาย แปลว่า session จบแล้ว client ไม่เคยลองใหม่เองในกรณีนี้ จึง
          // ลองใหม่หนึ่งครั้งด้วย ticket ใหม่ ถ้าครั้งนั้นถูกตัดอีกก็คือ session จบ
          // จริง ๆ
          if (retried) {
            set({ status: 'error', error: SESSION_EXPIRED });
            return;
          }

          retried = true;
          set({ status: 'connecting' });
          next.connect();
          return;
        }

        // transport หลุด: socket.io ต่อใหม่เองพร้อม backoff
        set({ status: 'connecting' });
      });

      next.on('connect_error', (error) => {
        // handshake ถูกปฏิเสธ (ไม่มี ticket หรือ ticket หมดอายุ, origin ผิด)
        // Socket.IO หยุดอยู่ตรงนี้ panel จึงแสดงสถานะให้ผู้ใช้ขอลองใหม่เอง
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
        // API ส่งภาพรวมมาทั้งก้อนหลังจบแต่ละรอบ คำตอบที่สตรีมมาครึ่ง ๆ จึงถูกทิ้ง
        // ตรงนี้แทนที่จะเอามาประกอบต่อ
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
      // dataVersion เป็นแค่ตัวนับที่หน้าเว็บเอาไว้เทียบ การเก็บค่าเดิมไว้ทำให้ตอน
      // logout ChatConnection ไม่ไป refresh หน้าที่ผู้ใช้กำลังออกไปแล้ว
      set({ ...INITIAL_STATE, dataVersion: get().dataVersion });
    },

    async send(text) {
      const message = text.trim();
      const current = socket;

      // ปุ่มส่งถูกปิดไว้ตอนข้อความว่างอยู่แล้ว จึงไม่มีอะไรต้องรายงานถ้าคนเรียก
      // ส่งมาอยู่ดี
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
        // ถูกตัดสินไปแล้วในแท็บอื่น หรือการ์ดใบนี้เก่าไปแล้ว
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

      // ระหว่างที่ API กำลังตอบอยู่ มันจะปฏิเสธคำสั่งนี้ด้วย CHAT_BUSY
      await acknowledge(current.emitWithAck('chat:reset'));
    },
  };
});
