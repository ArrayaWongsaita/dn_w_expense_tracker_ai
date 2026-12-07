import type { INestApplicationContext } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import type { Server, ServerOptions } from 'socket.io';

// รับเฉพาะ origin ของ web app เท่านั้น การตั้ง CORS อย่างเดียวแค่กันเบราว์เซอร์
// อ่านคำตอบ แต่ allowRequest ปฏิเสธ handshake เอง ซึ่งเป็นสิ่งที่หยุด script
// ที่ไม่สนใจ CORS
export class ChatIoAdapter extends IoAdapter {
  constructor(
    app: INestApplicationContext,
    private readonly origin: string,
  ) {
    super(app);
  }

  override createIOServer(
    port: number | undefined,
    options?: ServerOptions,
  ): Server {
    // การ spread ทำให้ options ที่ required กลายเป็น optional ใน type
    // แต่ object นี้ก็ยังเป็น ServerOptions เหมือนเดิม
    return super.createIOServer(port, {
      ...options,
      cors: { origin: this.origin },
      allowRequest: (request, callback) => {
        callback(null, request.headers.origin === this.origin);
      },
    } as ServerOptions);
  }
}
