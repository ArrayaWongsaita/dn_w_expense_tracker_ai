import { Module } from '@nestjs/common';
import { PersistenceModule } from '../persistence/persistence.module.js';
import { TransactionController } from './transaction.controller.js';
import { TransactionRepository } from './transaction.repository.js';
import { TransactionService } from './transaction.service.js';

@Module({
  imports: [PersistenceModule],
  controllers: [TransactionController],
  providers: [TransactionService, TransactionRepository],
  // ให้ ChatModule ใช้ใน tool ของ agent
  exports: [TransactionService],
})
export class TransactionModule {}
