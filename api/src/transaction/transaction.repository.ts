import { Injectable } from '@nestjs/common';
import { Prisma } from '../persistence/generated/prisma/client.js';
import { PrismaService } from '../persistence/prisma.service.js';
import { TransactionNotFoundError } from './transaction.errors.js';
import type {
  CreateTransactionData,
  Transaction,
  TransactionSearch,
  TransactionTotals,
  UpdateTransactionData,
} from './transaction.types.js';

@Injectable()
export class TransactionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findListByUserId(userId: string): Promise<{
    items: Transaction[];
    totalIncome: Prisma.Decimal;
    totalExpense: Prisma.Decimal;
  }> {
    // ใช้ transaction เดียว รายการและยอดรวมจึงมาจาก snapshot เดียวกัน
    // read committed จะได้ snapshot ใหม่ทุก statement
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

  findById(userId: string, id: string): Promise<Transaction | null> {
    // แถวของคนอื่นดูเหมือนแถวที่ไม่มีอยู่ทุกประการ
    return this.prisma.transaction.findFirst({ where: { id, userId } });
  }

  searchByUserId(
    userId: string,
    filter: TransactionSearch,
  ): Promise<Transaction[]> {
    return this.prisma.transaction.findMany({
      where: this.searchWhere(userId, filter),
      // ใหม่สุดก่อน โดยตัดสินเสมอด้วยหลักเดียวกับ route รายการ
      orderBy: [
        { transactionDate: 'desc' },
        { createdAt: 'desc' },
        { id: 'desc' },
      ],
      take: filter.limit,
    });
  }

  async summarizeByUserId(
    userId: string,
    filter: Omit<TransactionSearch, 'limit'>,
  ): Promise<TransactionTotals> {
    const groups = await this.prisma.transaction.groupBy({
      by: ['type', 'category'],
      where: this.searchWhere(userId, filter),
      _sum: { amount: true },
      orderBy: [{ type: 'asc' }, { category: 'asc' }],
    });

    const zero = new Prisma.Decimal(0);
    const totals: TransactionTotals = {
      totalIncome: zero,
      totalExpense: zero,
      byCategory: [],
    };

    for (const group of groups) {
      const total = group._sum.amount ?? zero;

      if (group.type === 'INCOME') {
        totals.totalIncome = totals.totalIncome.plus(total);
      } else {
        totals.totalExpense = totals.totalExpense.plus(total);
      }

      totals.byCategory.push({
        type: group.type,
        category: group.category,
        total,
      });
    }

    return totals;
  }

  async updateMany(
    userId: string,
    id: string,
    data: UpdateTransactionData,
  ): Promise<number> {
    const { count } = await this.prisma.transaction.updateMany({
      where: { id, userId },
      data,
    });

    // 0 หมายถึงไม่มีแถวนี้ หรือเป็นของคนอื่น
    return count;
  }

  async delete(userId: string, id: string): Promise<void> {
    const { count } = await this.prisma.transaction.deleteMany({
      where: { id, userId },
    });

    // แถวของคนอื่นดูเหมือนแถวที่ไม่มีอยู่ทุกประการ
    if (count === 0) {
      throw new TransactionNotFoundError();
    }
  }

  private searchWhere(
    userId: string,
    filter: Omit<TransactionSearch, 'limit'>,
  ): Prisma.TransactionWhereInput {
    const where: Prisma.TransactionWhereInput = { userId };

    if (filter.type) {
      where.type = filter.type;
    }

    if (filter.category) {
      where.category = filter.category;
    }

    // รวมทั้งสองวัน: คอลัมน์เก็บเป็น date เที่ยงคืนของแต่ละปลายจึงคลุม
    // ทั้งวัน
    if (filter.from || filter.to) {
      where.transactionDate = {
        ...(filter.from && { gte: filter.from }),
        ...(filter.to && { lte: filter.to }),
      };
    }

    return where;
  }
}
