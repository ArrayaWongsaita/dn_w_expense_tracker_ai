import { Injectable } from '@nestjs/common';
import { Prisma } from '../persistence/generated/prisma/client.js';
import type { CreateTransactionDto } from './dto/create-transaction.dto.js';
import { transactionIdParamsSchema } from './dto/transaction-id-params.dto.js';
import { TransactionNotFoundError } from './transaction.errors.js';
import { TransactionRepository } from './transaction.repository.js';
import type {
  Transaction,
  TransactionList,
  UpdateTransactionData,
} from './transaction.types.js';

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
      // ฟอร์มส่งมาเป็น number และ scale คงที่ช่วยเก็บหลักทศนิยมไว้
      amount: new Prisma.Decimal(dto.amount.toFixed(2)),
      category: dto.category,
      note: dto.note,
      transactionDate: parseDay(dto.transactionDate),
    });
  }

  async update(
    userId: string,
    id: string,
    changes: Partial<CreateTransactionDto>,
  ): Promise<Transaction> {
    // เหมือน findById: id ที่รูปแบบผิดไม่มีทางตรงกับแถวใด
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

    // undefined ไม่แตะ note; null ล้างมัน
    if (changes.note !== undefined) {
      data.note = changes.note;
    }

    if (changes.transactionDate !== undefined) {
      data.transactionDate = parseDay(changes.transactionDate);
    }

    const count = await this.transactionRepository.updateMany(userId, id, data);
    const updated =
      count > 0 ? await this.transactionRepository.findById(userId, id) : null;

    // ถูกลบระหว่างเขียนกับอ่าน หรือไม่เคยมีอยู่
    if (!updated) {
      throw new TransactionNotFoundError();
    }

    return updated;
  }

  delete(userId: string, id: string): Promise<void> {
    return this.transactionRepository.delete(userId, id);
  }
}

// คอลัมน์แบบ date ไม่มีเวลา เที่ยงคืน UTC ช่วยให้วันตรงกับที่ client ส่งมา
function parseDay(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}
