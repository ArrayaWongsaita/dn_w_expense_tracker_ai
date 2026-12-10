import { Inject, Logger } from '@nestjs/common';
import {
  WebSocketServer,
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  type OnGatewayInit,
} from '@nestjs/websockets';
import type { Namespace } from 'socket.io';
import { TokenService } from '../token/token.service.js';
import { UserService } from '../user/user.service.js';
import type { User } from '../user/user.types.js';
import type { AuthenticatedSocket } from './socket.types.js';

// คลาสแม่ของ gateway ที่ต้องลงชื่อเข้าใช้ ตรวจ token ตอนเชื่อมต่อให้
// gateway ลูกแค่ extends แล้วเขียน @SubscribeMessage() ของตัวเอง
//
// client ส่ง access token มาใน handshake: io(url, { auth: { token } })
//
// module ของ gateway ลูกต้อง import TokenModule และ UserModule
export abstract class AuthenticatedGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  // inject ผ่าน property แทน constructor คลาสลูกจึงไม่ต้องเขียน
  // constructor และ super(...) เอง
  @Inject(TokenService)
  private readonly tokenService: TokenService;

  @Inject(UserService)
  private readonly userService: UserService;

  // ชื่อ log เป็นชื่อคลาสลูก เช่น "ChatGateway"
  protected readonly logger = new Logger(this.constructor.name);

  // namespace ของ gateway นี้ ใช้ส่ง event ออกไป เช่น
  // this.server.to(userId).emit(...)
  @WebSocketServer()
  server: Namespace;

  // ตรวจ token ใน middleware ของ socket.io เพราะถูกเรียกก่อนเชื่อมต่อสำเร็จ
  // client ที่ไม่ผ่านจึงส่ง message มาไม่ได้เลย และฝั่ง client ได้ event
  // "connect_error" พร้อม message "Unauthorized"
  afterInit(namespace: Namespace) {
    namespace.use((socket, next) => {
      this.findUser(socket.handshake.auth.token)
        .then((user) => {
          if (!user) {
            return next(new Error('Unauthorized'));
          }
          socket.data.user = user;
          next();
        })
        .catch((error: unknown) => {
          this.logger.error('Socket authentication failed', error);
          next(new Error('Internal server error'));
        });
    });
  }

  // ถึงตรงนี้ client ผ่านการตรวจ token แล้ว จึงมี client.data.user เสมอ
  // คลาสลูก override ได้ แต่ต้องเรียก await super.handleConnection(client)
  async handleConnection(client: AuthenticatedSocket) {
    const { user } = client.data;

    // ให้ทุก socket ของผู้ใช้คนเดียวกัน (หลายแท็บ) อยู่ห้องเดียวกัน
    // ส่งหาผู้ใช้คนนี้ได้ด้วย this.server.to(user.id).emit(...)
    await client.join(user.id);
    this.logger.log(`Connected: ${user.email} (${client.id})`);
  }

  handleDisconnect(client: AuthenticatedSocket) {
    this.logger.log(`Disconnected: ${client.data.user?.email} (${client.id})`);
  }

  // คืน null ถ้า token ไม่มี ไม่ถูกต้อง หมดอายุ หรือผู้ใช้ถูกลบไปแล้ว
  private async findUser(token: unknown): Promise<User | null> {
    if (typeof token !== 'string') {
      return null;
    }

    const payload = await this.tokenService.verifyAccessToken(token);
    return payload ? this.userService.findById(payload.userId) : null;
  }
}
