'use client';

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { getSocketTokenAction } from './socket-token.action';

interface SocketState {
  socket: Socket | null;
}

interface SocketActions {
  connect: (namespace: string) => Socket;
  disconnect: () => void;
}

type SocketStore = SocketState & SocketActions;

const INITIAL_STATE: SocketState = {
  socket: null,
};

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
