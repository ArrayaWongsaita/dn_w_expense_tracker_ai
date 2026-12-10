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

export abstract class AuthenticatedGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @Inject(TokenService)
  private readonly tokenService: TokenService;

  @Inject(UserService)
  private readonly userService: UserService;

  protected readonly logger = new Logger(this.constructor.name);

  @WebSocketServer()
  server: Namespace;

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

  async handleConnection(client: AuthenticatedSocket) {
    const { user } = client.data;

    await client.join(user.id);
    this.logger.log(`Connected: ${user.email} (${client.id})`);
  }

  handleDisconnect(client: AuthenticatedSocket) {
    this.logger.log(`Disconnected: ${client.data.user?.email} (${client.id})`);
  }

  private async findUser(token: unknown): Promise<User | null> {
    if (typeof token !== 'string') {
      return null;
    }

    const payload = await this.tokenService.verifyAccessToken(token);
    return payload ? this.userService.findById(payload.userId) : null;
  }
}
