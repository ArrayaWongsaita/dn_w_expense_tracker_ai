import { Module } from '@nestjs/common';
import { AppConfigModule } from '../config/app-config.module.js';
import { TransactionModule } from '../transaction/transaction.module.js';
import { UserModule } from '../user/user.module.js';
import { ChatCheckpointer } from './chat.checkpointer.js';
import { ChatController } from './chat.controller.js';
import { ChatGateway } from './chat.gateway.js';
import { ChatService } from './chat.service.js';
import { ChatTicketService } from './chat-ticket.service.js';

@Module({
  imports: [AppConfigModule, UserModule, TransactionModule],
  controllers: [ChatController],
  providers: [ChatTicketService, ChatCheckpointer, ChatService, ChatGateway],
})
export class ChatModule {}
