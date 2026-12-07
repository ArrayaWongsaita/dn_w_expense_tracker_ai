import { Module } from '@nestjs/common';
import { PersistenceModule } from '../persistence/persistence.module.js';
import { TransactionController } from './transaction.controller.js';
import { TransactionRepository } from './transaction.repository.js';
import { TransactionService } from './transaction.service.js';

@Module({
  imports: [PersistenceModule],
  controllers: [TransactionController],
  providers: [TransactionService, TransactionRepository],
  // chat tool อ่านและเขียนผ่าน service นี้
  exports: [TransactionService],
})
export class TransactionModule {}
