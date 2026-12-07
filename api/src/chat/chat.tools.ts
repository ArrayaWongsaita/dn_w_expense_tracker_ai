import { Logger } from '@nestjs/common';
import { tool, type ToolRuntime } from 'langchain';
import { z } from 'zod';
import { createTransactionSchema } from '../transaction/dto/create-transaction.dto.js';
import { transactionIdParamsSchema } from '../transaction/dto/transaction-id-params.dto.js';
import { toTransactionDto } from '../transaction/dto/transaction.dto.js';
import { TransactionNotFoundError } from '../transaction/transaction.errors.js';
import { TransactionService } from '../transaction/transaction.service.js';

// run นี้ทำเพื่อใคร ไปถึง tool ทาง runtime.context เท่านั้น ไม่เคยผ่าน
// argument ที่ model เขียนเอง
export const chatContextSchema = z.object({ userId: z.string() });

export type ChatContext = z.infer<typeof chatContextSchema>;

const logger = new Logger('ChatTools');

// ข้อความคงที่ที่ผู้ใช้เห็น ต้องไม่มีรายละเอียดภายในเลย: ทั้ง model provider
// และผู้ใช้จะได้รับข้อความนี้ตรง ๆ
const READ_FAILED_TEXT = 'อ่านข้อมูลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง';
const WRITE_FAILED_TEXT = 'ระบบขัดข้อง ทำรายการไม่สำเร็จ กรุณาตรวจสอบรายการก่อนลองใหม่';

/**
 * tools ของ agent สำหรับ service หนึ่งตัว
 *
 * schema ที่นี่กลายเป็น JSON Schema ที่ model เห็น จึงใส่ได้แค่ zod type
 * ธรรมดา: ห้ามมี transform และ refinement กฎที่ REST API บังคับใช้จะถูกใช้
 * ในแต่ละ tool ด้วย schema เดียวกับที่ route ใช้ และเมื่อล้มเหลวจะคืนเป็น
 * ข้อความ เพื่อให้ agent อธิบายได้แทนที่จะเสีย turn ไป
 */
export function createChatTools(transactionService: TransactionService) {
  const listTransactions = safeTool(
    async (input, runtime: ToolRuntime<unknown, ChatContext>) => {
      const rows = await transactionService.search(runtime.context.userId, {
        ...(input.from && { from: input.from }),
        ...(input.to && { to: input.to }),
        ...(input.type && { type: input.type }),
        ...(input.category && { category: input.category }),
        ...(input.limit && { limit: input.limit }),
      });

      // array ว่างต้องออกไปเป็นข้อความ: LangChain อ่าน [] เป็น content block
      // แล้วบาง gateway ก็ปฏิเสธ tool message
      return JSON.stringify(rows.map(toTransactionDto));
    },
    {
      name: 'list_transactions',
      description:
        'ดูรายการรับ–จ่ายของผู้ใช้ เรียงใหม่ก่อน คืน id มาด้วย ใช้หา id ก่อนแก้หรือลบ',
      schema: z.object({
        from: z.iso
          .date()
          .optional()
          .describe('วันแรกของช่วง YYYY-MM-DD (รวมวันนั้น)'),
        to: z.iso
          .date()
          .optional()
          .describe('วันสุดท้ายของช่วง YYYY-MM-DD (รวมวันนั้น)'),
        type: z
          .enum(['INCOME', 'EXPENSE'])
          .optional()
          .describe('กรองเฉพาะรายรับหรือรายจ่าย'),
        category: z.string().optional().describe('กรองตามหมวดหมู่ (ตรงทั้งหมด)'),
        limit: z
          .number()
          .int()
          .min(1)
          .max(50)
          .optional()
          .describe('จำนวนรายการ สูงสุด 50 ค่าเริ่มต้น 20'),
      }),
    },
    READ_FAILED_TEXT,
  );

  const summarizeTransactions = safeTool(
    async (input, runtime: ToolRuntime<unknown, ChatContext>) => {
      const report = await transactionService.summarize(
        runtime.context.userId,
        {
          ...(input.from && { from: input.from }),
          ...(input.to && { to: input.to }),
        },
      );

      return JSON.stringify(report);
    },
    {
      name: 'summarize_transactions',
      description: 'สรุปยอดรวมและยอดแยกตามหมวดในช่วงวันที่',
      schema: z.object({
        from: z.iso
          .date()
          .optional()
          .describe('วันแรกของช่วง YYYY-MM-DD (รวมวันนั้น)'),
        to: z.iso
          .date()
          .optional()
          .describe('วันสุดท้ายของช่วง YYYY-MM-DD (รวมวันนั้น)'),
      }),
    },
    READ_FAILED_TEXT,
  );

  const createTransaction = safeTool(
    async (input, runtime: ToolRuntime<unknown, ChatContext>) => {
      // กฎเดียวกับ POST /transactions
      const parsed = createTransactionSchema.safeParse(input);

      if (!parsed.success) {
        return validationText(parsed.error);
      }

      const created = await transactionService.create(
        runtime.context.userId,
        parsed.data,
      );

      return JSON.stringify(toTransactionDto(created));
    },
    {
      name: 'create_transaction',
      description: 'เพิ่มรายการใหม่ (ต้องให้ผู้ใช้อนุมัติก่อน)',
      schema: z.object({
        type: z
          .enum(['INCOME', 'EXPENSE'])
          .describe('INCOME = รายรับ, EXPENSE = รายจ่าย'),
        amount: z
          .number()
          .positive()
          .max(9_999_999_999.99)
          .describe('จำนวนเงินเป็นบาท ทศนิยมไม่เกิน 2 ตำแหน่ง'),
        category: z.string().min(1).max(50).describe('หมวดหมู่'),
        note: z.string().max(200).optional().describe('บันทึกสั้น ๆ (ไม่บังคับ)'),
        transactionDate: z.iso.date().describe('วันที่ YYYY-MM-DD'),
      }),
    },
    WRITE_FAILED_TEXT,
  );

  const updateTransaction = safeTool(
    async (input, runtime: ToolRuntime<unknown, ChatContext>) => {
      const { id, ...changes } = input;

      if (!transactionIdParamsSchema.safeParse({ id }).success) {
        return 'ไม่พบรายการนี้';
      }

      // ทุกช่องที่ผู้ใช้ขอเปลี่ยน ภายใต้กฎเดียวกับการสร้าง
      const parsed = createTransactionSchema.partial().safeParse(changes);

      if (!parsed.success) {
        return validationText(parsed.error);
      }

      if (Object.keys(parsed.data).length === 0) {
        return 'ต้องระบุอย่างน้อยหนึ่งช่องที่จะแก้';
      }

      try {
        const updated = await transactionService.update(
          runtime.context.userId,
          id,
          parsed.data,
        );

        return JSON.stringify(toTransactionDto(updated));
      } catch (error) {
        if (error instanceof TransactionNotFoundError) {
          return notFoundText;
        }
        throw error;
      }
    },
    {
      name: 'update_transaction',
      description:
        'แก้บางช่องของรายการเดิม (ต้องให้ผู้ใช้อนุมัติก่อน) ต้องมี id ที่ได้จาก list_transactions',
      schema: z.object({
        id: z.uuid().describe('id ของรายการ'),
        type: z
          .enum(['INCOME', 'EXPENSE'])
          .optional()
          .describe('INCOME = รายรับ, EXPENSE = รายจ่าย'),
        amount: z
          .number()
          .positive()
          .max(9_999_999_999.99)
          .optional()
          .describe('จำนวนเงินเป็นบาท ทศนิยมไม่เกิน 2 ตำแหน่ง'),
        category: z.string().min(1).max(50).optional().describe('หมวดหมู่'),
        note: z
          .string()
          .max(200)
          .nullable()
          .optional()
          .describe('บันทึกสั้น ๆ ส่ง null เพื่อล้าง'),
        transactionDate: z.iso.date().optional().describe('วันที่ YYYY-MM-DD'),
      }),
    },
    WRITE_FAILED_TEXT,
  );

  const deleteTransaction = safeTool(
    async (input, runtime: ToolRuntime<unknown, ChatContext>) => {
      if (!transactionIdParamsSchema.safeParse({ id: input.id }).success) {
        return 'ไม่พบรายการนี้';
      }

      try {
        await transactionService.delete(runtime.context.userId, input.id);
      } catch (error) {
        if (error instanceof TransactionNotFoundError) {
          return notFoundText;
        }
        throw error;
      }

      return `ลบรายการ ${input.id} แล้ว`;
    },
    {
      name: 'delete_transaction',
      description:
        'ลบรายการตาม id (ต้องให้ผู้ใช้อนุมัติก่อน) ต้องมี id ที่ได้จาก list_transactions',
      schema: z.object({
        id: z.uuid().describe('id ของรายการที่จะลบ'),
      }),
    },
    WRITE_FAILED_TEXT,
  );

  return [
    listTransactions,
    summarizeTransactions,
    createTransaction,
    updateTransaction,
    deleteTransaction,
  ];
}

const notFoundText = 'ไม่พบรายการนี้ (อาจถูกลบไปแล้ว หรือไม่ใช่ของผู้ใช้)';

type ChatToolHandler<Input> = (
  input: Input,
  runtime: ToolRuntime<unknown, ChatContext>,
) => Promise<string>;

/**
 * ครอบ tool ด้วยที่ดักข้อผิดพลาดที่ไม่คาดคิด
 *
 * ถ้าปล่อย error ออกไป LangChain จะเอา error.message ไปเป็นผลลัพธ์ของ
 * tool ข้อผิดพลาดของฐานข้อมูลจึงไปถึง model provider และผู้ใช้ ข้อความที่
 * คืนออกไปจึงเป็นค่าคงที่ ส่วนสาเหตุจริงอยู่ที่ log เท่านั้น
 */
function safeTool<SchemaT extends z.ZodObject, NameT extends string>(
  handler: ChatToolHandler<z.output<SchemaT>>,
  fields: { name: NameT; description: string; schema: SchemaT },
  failureText: string,
) {
  return tool(
    async (
      input: z.output<SchemaT>,
      runtime: ToolRuntime<unknown, ChatContext>,
    ) => {
      try {
        return await handler(input, runtime);
      } catch (error) {
        logToolFailure(fields.name, error);
        return failureText;
      }
    },
    fields,
  );
}

// log มีแค่ชื่อ tool กับชนิดของ error ไม่มี message หรือ stack เพราะข้อมูล
// เหล่านั้นอาจมีรายละเอียดภายในที่ห้ามหลุดออกไป
function logToolFailure(toolName: string, error: unknown): void {
  const name = error instanceof Error ? error.constructor.name : typeof error;
  logger.error(`tool ${toolName} failed (${name})`);
}

function validationText(error: z.ZodError): string {
  const details = error.issues.map((issue) => {
    const field = issue.path.join('.');
    return field ? `${field}: ${issue.message}` : issue.message;
  });

  return `ข้อมูลไม่ถูกต้อง (${details.join(', ')})`;
}
