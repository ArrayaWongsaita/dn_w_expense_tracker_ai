import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import { OnEvent } from '@nestjs/event-emitter';
import { AuthenticatedGateway } from '../socket/authenticated.gateway.js';
import type { AuthenticatedSocket } from '../socket/socket.types.js';
import { ChatAgentService } from './agent/chat-agent.service.js';

@WebSocketGateway({ namespace: 'chat', cors: { origin: true } })
export class ChatGateway extends AuthenticatedGateway {
  constructor(private readonly chatAgent: ChatAgentService) {
    super();
  }

  @SubscribeMessage('message')
  async handleMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: { text: string },
  ) {
    const userId = client.data.user.id;

    // const pending = await this.chatAgent.pendingApproval(userId);
    // if (pending) {
    //   client.emit('approval:request', pending);
    //   client.emit('message:done');
    //   return;
    // }

    await this.streamToClient(client, this.chatAgent.reply(userId, body.text));
  }

  @SubscribeMessage('approval:decide')
  async handleDecision(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: { approved: boolean },
  ) {
    const userId = client.data.user.id;
    await this.streamToClient(
      client,
      this.chatAgent.resume(userId, body.approved),
    );
  }

  @SubscribeMessage('chat:reset')
  async handleReset(@ConnectedSocket() client: AuthenticatedSocket) {
    await this.chatAgent.reset(client.data.user.id);
  }

  @OnEvent('transactions.changed')
  handleTransactionsChanged(userId: string) {
    this.server.to(userId).emit('transactions:changed');
  }

  private async streamToClient(
    client: AuthenticatedSocket,
    reply: AsyncGenerator<string>,
  ) {
    try {
      for await (const text of reply) {
        client.emit('message:chunk', { text });
      }

      const pending = await this.chatAgent.pendingApproval(client.data.user.id);
      if (pending) {
        client.emit('approval:request', pending);
      }
    } catch (error) {
      this.logger.error('Chat agent failed', error);
      client.emit('message:chunk', {
        text: 'ขออภัย ตอนนี้ตอบไม่ได้ ลองใหม่อีกครั้ง',
      });
    } finally {
      client.emit('message:done');
    }
  }
}
