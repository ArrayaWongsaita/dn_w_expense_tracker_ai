import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { User } from '../user/user.types.js';
import {
  createTransactionSchema,
  type CreateTransactionDto,
} from './dto/create-transaction.dto.js';
import {
  updateTransactionSchema,
  type UpdateTransactionDto,
} from './dto/update-transaction.dto.js';
import {
  transactionIdParamsSchema,
  type TransactionIdParamsDto,
} from './dto/transaction-id-params.dto.js';
import {
  toTransactionDto,
  type TransactionDto,
} from './dto/transaction.dto.js';
import { TransactionService } from './transaction.service.js';
import type { TransactionSummary } from './transaction.types.js';

@Controller('transactions')
export class TransactionController {
  constructor(private readonly transactionService: TransactionService) {}

  @Get()
  // ข้อมูลส่วนบุคคล: ทั้งเบราว์เซอร์และ proxy ห้ามเก็บสำเนาไว้
  @Header('Cache-Control', 'no-store')
  async list(@CurrentUser() user: User): Promise<{
    data: { items: TransactionDto[]; summary: TransactionSummary };
  }> {
    const { items, summary } = await this.transactionService.list(user.id);

    return { data: { items: items.map(toTransactionDto), summary } };
  }

  @Post()
  async create(
    @CurrentUser() user: User,
    @Body({ schema: createTransactionSchema }) body: CreateTransactionDto,
  ): Promise<{ data: TransactionDto }> {
    const transaction = await this.transactionService.create(user.id, body);

    return { data: toTransactionDto(transaction) };
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: User,
    @Param({ schema: transactionIdParamsSchema })
    params: TransactionIdParamsDto,
    @Body({ schema: updateTransactionSchema }) body: UpdateTransactionDto,
  ): Promise<{ data: TransactionDto }> {
    const transaction = await this.transactionService.update(
      user.id,
      params.id,
      body,
    );

    return { data: toTransactionDto(transaction) };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(
    @CurrentUser() user: User,
    @Param({ schema: transactionIdParamsSchema })
    params: TransactionIdParamsDto,
  ): Promise<void> {
    await this.transactionService.delete(user.id, params.id);
  }
}
