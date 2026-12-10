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

// event ของ namespace "chat"
//   client → "message"          { text }       ส่งข้อความ
//   client → "approval:decide"  { approved }   true = อนุญาต, false = ไม่อนุญาต
//   client → "chat:reset"                      เริ่มแชทใหม่ (ลบประวัติ)
//   server → "message:chunk"    { text }       คำตอบทีละส่วน
//   server → "approval:request" string[]       agent ขออนุญาตก่อนเพิ่ม แก้ ลบ
//   server → "message:done"                    จบรอบนี้ (ส่งเสมอ)
//   server → "transactions:changed"            รายการของผู้ใช้เปลี่ยน ให้หน้าเว็บโหลดใหม่
//
// การตรวจ token และการเชื่อมต่ออยู่ใน AuthenticatedGateway
// cors เปิดให้ทุก origin ได้ เพราะยืนยันตัวตนด้วย token ใน handshake ไม่ใช่
// cookie เว็บอื่นจึงเชื่อมต่อแทนผู้ใช้ไม่ได้ถ้าไม่มี token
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

    // ยังมีคำขออนุญาตค้างอยู่ (เช่นรีเฟรชหน้าไป) ต้องตอบคำขอนั้นก่อน
    const pending = await this.chatAgent.pendingApproval(userId);
    if (pending) {
      client.emit('approval:request', pending);
      client.emit('message:done');
      return;
    }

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

  // agent แจ้งว่าเพิ่ม แก้ หรือลบรายการแล้ว (event ภายในแอป ดูพาร์ท 8 ของแล็บ)
  // ส่งต่อให้ทุกแท็บของผู้ใช้คนนี้ (room = userId ที่ AuthenticatedGateway join ไว้)
  @OnEvent('transactions.changed')
  handleTransactionsChanged(userId: string) {
    this.server.to(userId).emit('transactions:changed');
  }

  // ส่งคำตอบทีละส่วน ถ้า agent หยุดรออนุญาตก็ส่งคำขอให้ client ด้วย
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
      // ส่งเสมอ ไม่อย่างนั้นฝั่ง client จะรอ (busy) ค้าง
      client.emit('message:done');
    }
  }
}
