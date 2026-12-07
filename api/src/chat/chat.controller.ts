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

  // เบราว์เซอร์ใส่ access token ใน socket handshake จาก origin อื่นไม่ได้
  // web app จึงแลกเป็น ticket อายุ 60 วินาที แล้วให้ socket ส่ง ticket แทน
  @Post('ticket')
  @HttpCode(HttpStatus.OK)
  // ข้อมูลส่วนบุคคล: ทั้งเบราว์เซอร์และ proxy ห้ามเก็บสำเนาไว้
  @Header('Cache-Control', 'no-store')
  async ticket(
    // AccessTokenGuard ใส่ทั้งผู้ใช้และเวลาหมดอายุของ token ไว้ที่นี่
    @Req() request: AuthenticatedRequest,
  ): Promise<{ data: { ticket: string } }> {
    const ticket = await this.chatTicketService.issue(
      request.user.id,
      request.tokenExpiresAt,
    );

    return { data: { ticket } };
  }
}
