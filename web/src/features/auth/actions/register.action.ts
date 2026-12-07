'use server';

import { z } from 'zod';
import { ApiError, toFieldErrors } from '@/lib/api';
import { registerUser } from '../api/auth.api';
import {
  registerSchema,
  type RegisterFormInput,
} from '../schemas/register.schema';

type RegisterFieldErrors = Partial<Record<keyof RegisterFormInput, string>>;

export type RegisterActionResult =
  | { ok: true }
  | {
      ok: false;
      fieldErrors: RegisterFieldErrors;
      // An error that belongs to no single field, shown above the form.
      formError?: string;
    };

const FORM_ERROR = 'สมัครใช้งานไม่สำเร็จ กรุณาลองใหม่อีกครั้ง';

// A Server Action is a public endpoint: anyone can call it without the form,
// so the input is untrusted and validated again here.
export async function registerAction(
  input: unknown,
): Promise<RegisterActionResult> {
  const parsed = registerSchema.safeParse(input);

  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);

    return {
      ok: false,
      fieldErrors: {
        email: fieldErrors.email?.[0],
        password: fieldErrors.password?.[0],
        confirmPassword: fieldErrors.confirmPassword?.[0],
      },
    };
  }

  const { email, password } = parsed.data;

  // Never throw from here: the client would get a generic error instead of a
  // result it can show.
  try {
    await registerUser({ email, password });
  } catch (error) {
    return toFailure(error);
  }

  return { ok: true };
}

function toFailure(error: unknown): RegisterActionResult {
  if (!(error instanceof ApiError)) {
    // Not from the API layer: log the type only, the value may hold the input.
    console.error('registerAction: unexpected error', typeof error);
    return { ok: false, fieldErrors: {}, formError: FORM_ERROR };
  }

  if (error.code === 'EMAIL_ALREADY_EXISTS') {
    return { ok: false, fieldErrors: { email: 'อีเมลนี้ถูกใช้แล้ว' } };
  }

  if (error.code === 'VALIDATION_ERROR') {
    const fieldErrors = toFieldErrors(error, ['email', 'password']);

    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, fieldErrors };
    }
  }

  // Status and code only; ApiError carries no request data.
  console.error(`registerAction: API error ${error.status} ${error.code}`);
  return { ok: false, fieldErrors: {}, formError: FORM_ERROR };
}
