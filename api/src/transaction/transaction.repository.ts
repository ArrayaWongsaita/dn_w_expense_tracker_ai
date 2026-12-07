import { Injectable } from '@nestjs/common';
import { Prisma } from '../persistence/generated/prisma/client.js';
import { PrismaService } from '../persistence/prisma.service.js';
import { TransactionNotFoundError } from './transaction.errors.js';
import type {
  CreateTransactionData,
  Transaction,
} from './transaction.types.js';

@Injectable()
export class TransactionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findListByUserId(userId: string): Promise<{
    items: Transaction[];
    totalIncome: Prisma.Decimal;
    totalExpense: Prisma.Decimal;
  }> {
    // One transaction, so the list and the totals describe the same snapshot.
    // Read committed would take a new snapshot per statement.
    const [items, totals] = await this.prisma.$transaction(
      [
        this.prisma.transaction.findMany({
          where: { userId },
          orderBy: [
            { transactionDate: 'desc' },
            { createdAt: 'desc' },
            { id: 'desc' },
          ],
        }),
        this.prisma.transaction.groupBy({
          by: ['type'],
          where: { userId },
          _sum: { amount: true },
        }),
      ],
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );

    const sumFor = (type: 'INCOME' | 'EXPENSE') =>
      totals.find((total) => total.type === type)?._sum.amount ??
      new Prisma.Decimal(0);

    return {
      items,
      totalIncome: sumFor('INCOME'),
      totalExpense: sumFor('EXPENSE'),
    };
  }

  create(userId: string, data: CreateTransactionData): Promise<Transaction> {
    return this.prisma.transaction.create({
      data: {
        userId,
        type: data.type,
        amount: data.amount,
        category: data.category,
        note: data.note,
        transactionDate: data.transactionDate,
      },
    });
  }

  async delete(userId: string, id: string): Promise<void> {
    const { count } = await this.prisma.transaction.deleteMany({
      where: { id, userId },
    });

    // Somebody else's row looks exactly like a missing one.
    if (count === 0) {
      throw new TransactionNotFoundError();
    }
  }
}
