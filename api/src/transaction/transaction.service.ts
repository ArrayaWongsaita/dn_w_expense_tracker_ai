import { Injectable } from '@nestjs/common';
import { Prisma } from '../persistence/generated/prisma/client.js';
import type { CreateTransactionDto } from './dto/create-transaction.dto.js';
import { transactionIdParamsSchema } from './dto/transaction-id-params.dto.js';
import { TransactionNotFoundError } from './transaction.errors.js';
import { TransactionRepository } from './transaction.repository.js';
import type {
  Transaction,
  TransactionList,
  TransactionReport,
  TransactionSearchFilter,
  UpdateTransactionData,
} from './transaction.types.js';

// How many rows a search returns when the caller doesn't say, and the most it
// may ask for.
const DEFAULT_SEARCH_LIMIT = 20;
const MAX_SEARCH_LIMIT = 50;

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
      transactionDate: parseDay(dto.transactionDate),
    });
  }

  search(
    userId: string,
    filter: TransactionSearchFilter,
  ): Promise<Transaction[]> {
    return this.transactionRepository.searchByUserId(userId, {
      ...(filter.from && { from: parseDay(filter.from) }),
      ...(filter.to && { to: parseDay(filter.to) }),
      ...(filter.type && { type: filter.type }),
      ...(filter.category && { category: filter.category }),
      limit: Math.min(
        Math.max(filter.limit ?? DEFAULT_SEARCH_LIMIT, 1),
        MAX_SEARCH_LIMIT,
      ),
    });
  }

  async summarize(
    userId: string,
    filter: Pick<TransactionSearchFilter, 'from' | 'to'>,
  ): Promise<TransactionReport> {
    const { totalIncome, totalExpense, byCategory } =
      await this.transactionRepository.summarizeByUserId(userId, {
        ...(filter.from && { from: parseDay(filter.from) }),
        ...(filter.to && { to: parseDay(filter.to) }),
      });

    return {
      totalIncome: totalIncome.toNumber(),
      totalExpense: totalExpense.toNumber(),
      balance: totalIncome.minus(totalExpense).toNumber(),
      byCategory: byCategory.map((group) => ({
        type: group.type,
        category: group.category,
        total: group.total.toNumber(),
      })),
    };
  }

  async findById(userId: string, id: string): Promise<Transaction | null> {
    // The column is a Postgres uuid, so any other string would make Prisma
    // throw; a malformed id is just a row that isn't there.
    if (!transactionIdParamsSchema.safeParse({ id }).success) {
      return null;
    }

    return this.transactionRepository.findById(userId, id);
  }

  async update(
    userId: string,
    id: string,
    changes: Partial<CreateTransactionDto>,
  ): Promise<Transaction> {
    // Same as findById: a malformed id can't match a row.
    if (!transactionIdParamsSchema.safeParse({ id }).success) {
      throw new TransactionNotFoundError();
    }

    const data: UpdateTransactionData = {};

    if (changes.type !== undefined) {
      data.type = changes.type;
    }

    if (changes.amount !== undefined) {
      data.amount = new Prisma.Decimal(changes.amount.toFixed(2));
    }

    if (changes.category !== undefined) {
      data.category = changes.category;
    }

    // undefined leaves the note alone; null clears it.
    if (changes.note !== undefined) {
      data.note = changes.note;
    }

    if (changes.transactionDate !== undefined) {
      data.transactionDate = parseDay(changes.transactionDate);
    }

    const count = await this.transactionRepository.updateMany(userId, id, data);
    const updated =
      count > 0 ? await this.transactionRepository.findById(userId, id) : null;

    // Deleted between the write and the read, or never there.
    if (!updated) {
      throw new TransactionNotFoundError();
    }

    return updated;
  }

  delete(userId: string, id: string): Promise<void> {
    return this.transactionRepository.delete(userId, id);
  }
}

// A date column has no time; UTC midnight keeps the day the client sent.
function parseDay(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}
