import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AppConfigModule } from './config/app-config.module.js';
import { PersistenceModule } from './persistence/persistence.module.js';
import { AccessTokenGuard } from './auth/access-token.guard.js';
import { AuthModule } from './auth/auth.module.js';
import { UserModule } from './user/user.module.js';
import { HashModule } from './hash/hash.module.js';
import { TokenModule } from './token/token.module.js';
import { TransactionModule } from './transaction/transaction.module.js';
import { ChatModule } from './chat/chat.module.js';

@Module({
  imports: [
    AppConfigModule,
    PersistenceModule,
    AuthModule,
    UserModule,
    HashModule,
    TokenModule,
    TransactionModule,
    ChatModule,
  ],
  controllers: [],
  providers: [
    // Global guards, all declared here so their order is explicit: Nest runs
    // them in the order listed.
    //
    // Every route requires sign-in unless marked @Public(). Needs TokenModule
    // and UserModule, imported above.
    { provide: APP_GUARD, useClass: AccessTokenGuard },
  ],
})
export class AppModule {}
