import type { INestApplicationContext } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import type { Server, ServerOptions } from 'socket.io';

// Accepts the web app's origin and nothing else. The CORS setting alone only
// keeps browsers from reading a reply; allowRequest refuses the handshake
// itself, which is what stops a script that ignores CORS.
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
    // The spread turns required options into optional ones in the type; the
    // object is a ServerOptions all the same.
    return super.createIOServer(port, {
      ...options,
      cors: { origin: this.origin },
      allowRequest: (request, callback) => {
        callback(null, request.headers.origin === this.origin);
      },
    } as ServerOptions);
  }
}
