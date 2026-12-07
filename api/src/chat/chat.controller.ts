import {
  Controller,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/access-token.guard.js';
import { ChatTicketService } from './chat-ticket.service.js';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatTicketService: ChatTicketService) {}

  // The browser can't put its access token on a socket handshake from another
  // origin, so the web app trades it for a 60-second ticket that the socket
  // sends instead.
  @Post('ticket')
  @HttpCode(HttpStatus.OK)
  // Personal data: neither the browser nor a proxy may keep a copy.
  @Header('Cache-Control', 'no-store')
  async ticket(
    // AccessTokenGuard put both the user and the token's expiry here.
    @Req() request: AuthenticatedRequest,
  ): Promise<{ data: { ticket: string } }> {
    const ticket = await this.chatTicketService.issue(
      request.user.id,
      request.tokenExpiresAt,
    );

    return { data: { ticket } };
  }
}
