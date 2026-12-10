import { Module } from '@nestjs/common';
import { AppConfigModule } from '../config/app-config.module.js';
import { TokenModule } from '../token/token.module.js';
import { TransactionModule } from '../transaction/transaction.module.js';
import { UserModule } from '../user/user.module.js';
import { ChatAgentService } from './agent/chat-agent.service.js';
import { ChatGateway } from './chat.gateway.js';

@Module({
  imports: [AppConfigModule, TokenModule, TransactionModule, UserModule],
  providers: [ChatGateway, ChatAgentService],
})
export class ChatModule {}
