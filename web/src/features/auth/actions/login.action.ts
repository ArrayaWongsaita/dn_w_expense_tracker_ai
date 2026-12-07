'use server';

import { z } from 'zod';
import { ApiError, toFieldErrors } from '@/lib/api';
import { setAccessToken } from '@/lib/session';
import { loginUser } from '../api/auth.api';
import { loginSchema, type LoginFormInput } from '../schemas/login.schema';

type LoginFieldErrors = Partial<Record<keyof LoginFormInput, string>>;

export type LoginActionResult =
  | { ok: true }
  | {
      ok: false;
      fieldErrors: LoginFieldErrors;
      // An error that belongs to no single field, shown above the form.
      formError?: string;
    };

const FORM_ERROR = 'เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง';
const INVALID_CREDENTIALS = 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';

// A Server Action is a public endpoint: anyone can call it without the form,
// so the input is untrusted and validated again here.
export async function loginAction(input: unknown): Promise<LoginActionResult> {
  const parsed = loginSchema.safeParse(input);

  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);

    return {
      ok: false,
      fieldErrors: {
        email: fieldErrors.email?.[0],
        password: fieldErrors.password?.[0],
      },
    };
  }

  const { email, password } = parsed.data;

  // Never throw from here: the client would get a generic error instead of a
  // result it can show.
  try {
    const { accessToken } = await loginUser({ email, password });
    await setAccessToken(accessToken);
  } catch (error) {
    return toFailure(error);
  }

  return { ok: true };
}

function toFailure(error: unknown): LoginActionResult {
  if (!(error instanceof ApiError)) {
    // Not from the API layer: log the type only, the value may hold the input
    // or the token.
    console.error('loginAction: unexpected error', typeof error);
    return { ok: false, fieldErrors: {}, formError: FORM_ERROR };
  }

  // A form error rather than an email or password error: like the API, don't
  // reveal which emails have an account.
  if (error.code === 'INVALID_CREDENTIALS') {
    return { ok: false, fieldErrors: {}, formError: INVALID_CREDENTIALS };
  }

  if (error.code === 'VALIDATION_ERROR') {
    const fieldErrors = toFieldErrors(error, ['email', 'password']);

    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, fieldErrors };
    }
  }

  // Status and code only; ApiError carries no request data.
  console.error(`loginAction: API error ${error.status} ${error.code}`);
  return { ok: false, fieldErrors: {}, formError: FORM_ERROR };
}
