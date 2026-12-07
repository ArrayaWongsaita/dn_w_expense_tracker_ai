import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  type OnGatewayInit,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { Public } from '../auth/public.decorator.js';
import { UserService } from '../user/user.service.js';
import { ChatTicketService } from './chat-ticket.service.js';
import { ChatService } from './chat.service.js';
import type { ChatAck } from './chat.types.js';
import { chatDecideSchema } from './dto/chat-decide.dto.js';
import { chatSendSchema } from './dto/chat-send.dto.js';

// The handshake puts the user here; every event reads it from the socket, never
// from the payload.
type ChatSocket = Socket & { data: { userId: string } };

// The global AccessTokenGuard would read an HTTP request from a socket and
// throw on every event; the ticket checked in the handshake is the socket's
// sign-in instead.
@Public()
@WebSocketGateway()
export class ChatGateway implements OnGatewayInit {
  private readonly logger = new Logger(ChatGateway.name);

  @WebSocketServer()
  server: Server;

  constructor(
    private readonly chatService: ChatService,
    private readonly ticketService: ChatTicketService,
    private readonly userService: UserService,
  ) {}

  afterInit(server: Server): void {
    this.chatService.events.on('state', (userId, state) => {
      server.to(userRoom(userId)).emit('chat:state', state);
    });
    this.chatService.events.on('token', (userId, delta) => {
      server.to(userRoom(userId)).emit('chat:token', { delta });
    });
    this.chatService.events.on('error', (userId, code) => {
      server.to(userRoom(userId)).emit('chat:error', { code });
    });
    this.chatService.events.on('changed', (userId) => {
      server.to(userRoom(userId)).emit('transactions:changed');
    });

    server.use((socket, next) => {
      void this.authenticate(socket, next);
    });
  }

  @SubscribeMessage('chat:sync')
  async sync(@ConnectedSocket() socket: ChatSocket): Promise<ChatAck> {
    return this.respond(() => this.chatService.sync(socket.data.userId));
  }

  @SubscribeMessage('chat:send')
  async send(
    @ConnectedSocket() socket: ChatSocket,
    @MessageBody() payload: unknown,
  ): Promise<ChatAck> {
    const parsed = chatSendSchema.safeParse(payload);

    if (!parsed.success) {
      return { ok: false, code: 'INVALID_INPUT' };
    }

    return this.respond(() =>
      this.chatService.send(socket.data.userId, parsed.data),
    );
  }

  @SubscribeMessage('chat:decide')
  async decide(
    @ConnectedSocket() socket: ChatSocket,
    @MessageBody() payload: unknown,
  ): Promise<ChatAck> {
    const parsed = chatDecideSchema.safeParse(payload);

    if (!parsed.success) {
      return { ok: false, code: 'INVALID_INPUT' };
    }

    return this.respond(() =>
      this.chatService.decide(socket.data.userId, parsed.data),
    );
  }

  @SubscribeMessage('chat:reset')
  async reset(@ConnectedSocket() socket: ChatSocket): Promise<ChatAck> {
    return this.respond(() => this.chatService.reset(socket.data.userId));
  }

  // The handshake is the only door: a valid, unexpired ticket for a user who
  // still exists, from the web origin the adapter allows.
  private async authenticate(
    socket: Socket,
    next: (error?: Error) => void,
  ): Promise<void> {
    try {
      const auth = socket.handshake.auth as { ticket?: unknown } | undefined;
      const ticket = auth?.ticket;

      if (typeof ticket !== 'string') {
        next(new Error('UNAUTHENTICATED'));
        return;
      }

      const claims = await this.ticketService.verify(ticket);
      const user = claims && (await this.userService.findById(claims.userId));
      const expiresIn = claims
        ? claims.sessionExpiresAt * 1000 - Date.now()
        : 0;

      if (!claims || !user || expiresIn <= 0) {
        next(new Error('UNAUTHENTICATED'));
        return;
      }

      socket.data.userId = user.id;
      void socket.join(userRoom(user.id));

      // The session's end also ends the socket, even in a tab left open.
      const timer = setTimeout(() => socket.disconnect(true), expiresIn);
      socket.once('disconnect', () => clearTimeout(timer));

      next();
    } catch (error) {
      this.logFailure(error);
      next(new Error('UNAUTHENTICATED'));
    }
  }

  // A handler never throws: Nest's global HTTP filter does not run for
  // gateways, and the adapter would only log the error without answering the
  // client.
  private async respond(action: () => Promise<ChatAck>): Promise<ChatAck> {
    try {
      return await action();
    } catch (error) {
      this.logFailure(error);

      // Among the four codes, the one that tells the client to try again.
      return { ok: false, code: 'CHAT_BUSY' };
    }
  }

  // Never a message or a ticket: only enough to find the bug.
  private logFailure(error: unknown): void {
    const name = error instanceof Error ? error.name : typeof error;
    this.logger.error(`chat socket failed (${name})`);
  }
}

function userRoom(userId: string): string {
  return `user:${userId}`;
}
