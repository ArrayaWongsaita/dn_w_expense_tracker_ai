'use server';

import { deleteTransaction } from '../api/transaction.api';
import { transactionIdSchema } from '../schemas/transaction-id.schema';
import {
  toInvalidIdFailure,
  toTransactionActionFailure,
  type DeleteTransactionActionResult,
} from './transaction-action-result';

// A Server Action is a public endpoint: anyone can call it without the delete
// button, so the input is untrusted and validated again here.
export async function deleteTransactionAction(
  input: unknown,
): Promise<DeleteTransactionActionResult> {
  const parsed = transactionIdSchema.safeParse(input);

  if (!parsed.success) {
    return toInvalidIdFailure(parsed.error);
  }

  // Never throw from here: the client would get a generic error instead of a
  // message it can show.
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
