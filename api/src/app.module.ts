import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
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
    // event ภายในแอป เช่น agent แจ้งว่ารายการเปลี่ยน (ดู ChatGateway)
    EventEmitterModule.forRoot(),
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
    // Global guard ทั้งหมดประกาศไว้ที่นี่ เพื่อให้ลำดับชัดเจน: Nest รัน
    // ตามลำดับที่เขียนไว้
    //
    // ทุก route ต้องลงชื่อเข้าใช้ ยกเว้นที่ทำเครื่องหมาย @Public() ต้องใช้
    // TokenModule และ UserModule ที่ import ไว้ด้านบน
    { provide: APP_GUARD, useClass: AccessTokenGuard },
  ],
})
export class AppModule {}
