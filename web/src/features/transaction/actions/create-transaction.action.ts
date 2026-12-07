'use server';

import { z } from 'zod';
import { ApiError, toFieldErrors } from '@/lib/api';
import { createTransaction } from '../api/transaction.api';
import {
  createTransactionSchema,
  type CreateTransactionFormInput,
} from '../schemas/create-transaction.schema';
import { toTransactionActionFailure } from './transaction-action-result';

type CreateTransactionFieldErrors = Partial<
  Record<keyof CreateTransactionFormInput, string>
>;

export type CreateTransactionActionResult =
  | { ok: true }
  | {
      ok: false;
      fieldErrors: CreateTransactionFieldErrors;
      // An error that belongs to no single field, shown above the form.
      formError?: string;
    };

// The form is sent as its raw values (the amount is a string), so this parses
// exactly what the form's schema parses, including the amount conversion.
const FIELDS = [
  'type',
  'amount',
  'category',
  'note',
  'transactionDate',
] as const;

// A Server Action is a public endpoint: anyone can call it without the form,
// so the input is untrusted and validated again here.
export async function createTransactionAction(
  input: unknown,
): Promise<CreateTransactionActionResult> {
  const parsed = createTransactionSchema.safeParse(input);

  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);

    return {
      ok: false,
      fieldErrors: {
        type: fieldErrors.type?.[0],
        amount: fieldErrors.amount?.[0],
        category: fieldErrors.category?.[0],
        note: fieldErrors.note?.[0],
        transactionDate: fieldErrors.transactionDate?.[0],
      },
    };
  }

  // Never throw from here: the client would get a generic error instead of a
  // result it can show.
  try {
    await createTransaction(parsed.data);
  } catch (error) {
    return toFailure(error);
  }

  return { ok: true };
}

async function toFailure(
  error: unknown,
): Promise<CreateTransactionActionResult> {
  // The form's own schema already passed, so the API can only disagree about
  // a field when its rules are stricter than ours.
  if (error instanceof ApiError && error.code === 'VALIDATION_ERROR') {
    const fieldErrors = toFieldErrors(error, FIELDS);

    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, fieldErrors };
    }
  }

  return {
    ok: false,
    fieldErrors: {},
    formError: await toTransactionActionFailure(
      error,
      'createTransactionAction',
    ),
  };
}
