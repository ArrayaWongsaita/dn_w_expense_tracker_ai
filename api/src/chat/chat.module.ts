import { Module } from '@nestjs/common';
import { AppConfigModule } from '../config/app-config.module.js';
import { ChatController } from './chat.controller.js';
import { ChatTicketService } from './chat-ticket.service.js';

@Module({
  imports: [AppConfigModule],
  controllers: [ChatController],
  providers: [ChatTicketService],
})
export class ChatModule {}
