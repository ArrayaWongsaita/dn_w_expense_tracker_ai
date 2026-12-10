'use client';

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { getSocketTokenAction } from './socket-token.action';

interface SocketState {
  socket: Socket | null;
}

interface SocketActions {
  // เชื่อมต่อ namespace เช่น 'chat' ถ้าต่ออยู่แล้วคืนตัวเดิม
  connect: (namespace: string) => Socket;
  disconnect: () => void;
}

type SocketStore = SocketState & SocketActions;

const INITIAL_STATE: SocketState = {
  socket: null,
};

// เก็บ socket ตัวเดียวของแท็บนี้ไว้ให้ทุก feature ใช้ร่วมกัน
// socket ต่อตรงไปที่ NestJS ไม่ผ่าน Next.js server (ข้อยกเว้นของกฎ BFF)
export const useSocketStore = create<SocketStore>()((set, get) => ({
  ...INITIAL_STATE,

  connect(namespace) {
    const current = get().socket;
    if (current) {
      return current;
    }

    const baseUrl = process.env.NEXT_PUBLIC_SOCKET_URL;
    if (!baseUrl) {
      throw new Error('NEXT_PUBLIC_SOCKET_URL is not set');
    }

    const socket = io(new URL(namespace, baseUrl).toString(), {
      // socket.io เรียกฟังก์ชันนี้ทุกครั้งที่ (re)connect จึงได้ token ล่าสุด
      // จาก cookie เสมอ ถ้าขอ token ไม่ได้ก็ส่งไปเปล่า ๆ ให้ server ปฏิเสธ
      auth: (callback) => {
        getSocketTokenAction()
          .then((token) => callback({ token }))
          .catch(() => callback({}));
      },
    });

    set({ socket });
    return socket;
  },

  disconnect() {
    get().socket?.disconnect();
    set(INITIAL_STATE);
  },
}));
