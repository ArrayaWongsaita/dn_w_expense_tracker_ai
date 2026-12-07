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

/**
 * tools ของ agent สำหรับ service หนึ่งตัว
 *
 * schema ที่นี่กลายเป็น JSON Schema ที่ model เห็น จึงใส่ได้แค่ zod type
 * ธรรมดา: ห้ามมี transform และ refinement กฎที่ REST API บังคับใช้จะถูกใช้
 * ในแต่ละ tool ด้วย schema เดียวกับที่ route ใช้ และเมื่อล้มเหลวจะคืนเป็น
 * ข้อความ เพื่อให้ agent อธิบายได้แทนที่จะเสีย turn ไป
 */
export function createChatTools(transactionService: TransactionService) {
  const listTransactions = tool(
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
  );

  const summarizeTransactions = tool(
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
  );

  const createTransaction = tool(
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
  );

  const updateTransaction = tool(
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
  );

  const deleteTransaction = tool(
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

function validationText(error: z.ZodError): string {
  const details = error.issues.map((issue) => {
    const field = issue.path.join('.');
    return field ? `${field}: ${issue.message}` : issue.message;
  });

  return `ข้อมูลไม่ถูกต้อง (${details.join(', ')})`;
}
