import { Injectable } from '@nestjs/common';
import { Prisma } from '../persistence/generated/prisma/client.js';
import type { CreateTransactionDto } from './dto/create-transaction.dto.js';
import { TransactionRepository } from './transaction.repository.js';
import type { Transaction, TransactionList } from './transaction.types.js';

@Injectable()
export class TransactionService {
  constructor(private readonly transactionRepository: TransactionRepository) {}

  async list(userId: string): Promise<TransactionList> {
    const { items, totalIncome, totalExpense } =
      await this.transactionRepository.findListByUserId(userId);

    return {
      items,
      summary: {
        totalIncome: totalIncome.toNumber(),
        totalExpense: totalExpense.toNumber(),
        balance: totalIncome.minus(totalExpense).toNumber(),
      },
    };
  }

  create(userId: string, dto: CreateTransactionDto): Promise<Transaction> {
    return this.transactionRepository.create(userId, {
      type: dto.type,
      // The form sends a number, and a fixed scale keeps its decimal digits.
      amount: new Prisma.Decimal(dto.amount.toFixed(2)),
      category: dto.category,
      note: dto.note,
      // A date column has no time; UTC midnight keeps the day the client sent.
      transactionDate: new Date(`${dto.transactionDate}T00:00:00.000Z`),
    });
  }

  delete(userId: string, id: string): Promise<void> {
    return this.transactionRepository.delete(userId, id);
  }
}
