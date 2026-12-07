'use server';

import { deleteTransaction } from '../api/transaction.api';
import { transactionIdSchema } from '../schemas/transaction-id.schema';
import {
  toInvalidIdFailure,
  toTransactionActionFailure,
  type DeleteTransactionActionResult,
} from './transaction-action-result';

// Server Action คือ endpoint สาธารณะ ใครก็เรียกได้โดยไม่ผ่านปุ่มลบ input จึงไม่
// ไว้ใจได้ และต้อง validate ซ้ำที่นี่
export async function deleteTransactionAction(
  input: unknown,
): Promise<DeleteTransactionActionResult> {
  const parsed = transactionIdSchema.safeParse(input);

  if (!parsed.success) {
    return toInvalidIdFailure(parsed.error);
  }

  // ห้าม throw จากตรงนี้เด็ดขาด ไม่อย่างนั้นฝั่ง client จะได้ error กว้าง ๆ แทน
  // ข้อความที่เอาไปแสดงได้
  try {
    await deleteTransaction(parsed.data.id);
  } catch (error) {
    return {
      ok: false,
      formError: await toTransactionActionFailure(
        error,
        'deleteTransactionAction',
      ),
    };
  }

  return { ok: true };
}
