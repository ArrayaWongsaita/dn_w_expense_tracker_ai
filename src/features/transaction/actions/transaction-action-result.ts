import 'server-only';

// Shared by the transaction actions. Not 'use server': every export of such a
// file becomes a callable action, and these are helpers.

import { z } from 'zod';
import { ApiError } from '@/lib/api';
import { clearAccessToken } from '@/lib/session';
import type { TransactionIdInput } from '../schemas/transaction-id.schema';

// No fieldErrors: the delete button has no field for the user to fix, so every
// failure is one message for a toast.
export type DeleteTransactionActionResult =
  { ok: true } | { ok: false; formError: string };

const FORM_ERROR = 'ทำรายการไม่สำเร็จ กรุณาลองใหม่อีกครั้ง';
const UNAUTHENTICATED = 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่';
const TRANSACTION_NOT_FOUND = 'ไม่พบรายการนี้ อาจถูกลบไปแล้ว';

// The toast the delete button shows for anything the API refused.
export async function toTransactionActionFailure(
  error: unknown,
  actionName: string,
): Promise<string> {
  if (!(error instanceof ApiError)) {
    console.error(`${actionName}: unexpected error`, typeof error);
    return FORM_ERROR;
  }

  // No redirect from an action (see conventions). Deleting the cookie makes
  // Next re-render the page in the same response, which finds no session and
  // sends the user to /login; the message is for the moment before that.
  if (error.code === 'UNAUTHENTICATED') {
    await clearAccessToken();
    return UNAUTHENTICATED;
  }

  // Another tab (or the API's own row) already removed it: the list the page
  // shows is out of date, which is why the caller refreshes either way.
  if (error.code === 'TRANSACTION_NOT_FOUND') {
    return TRANSACTION_NOT_FOUND;
  }

  // Status and code only; ApiError carries no request data.
  console.error(`${actionName}: API error ${error.status} ${error.code}`);
  return FORM_ERROR;
}

// The input failed the schema: a caller that skipped the delete button.
export function toInvalidIdFailure(
  error: z.ZodError<TransactionIdInput>,
): DeleteTransactionActionResult {
  const { fieldErrors } = z.flattenError(error);

  return { ok: false, formError: fieldErrors.id?.[0] ?? FORM_ERROR };
}
