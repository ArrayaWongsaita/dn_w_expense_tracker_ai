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
      // error ที่ไม่ได้เป็นของ field ไหนเลย แสดงเหนือฟอร์ม
      formError?: string;
    };

const FORM_ERROR = 'สมัครใช้งานไม่สำเร็จ กรุณาลองใหม่อีกครั้ง';

// Server Action คือ endpoint สาธารณะ ใครก็เรียกได้โดยไม่ผ่านฟอร์ม input จึงไม่
// ไว้ใจได้ และต้อง validate ซ้ำที่นี่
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

  // ห้าม throw จากตรงนี้เด็ดขาด ไม่อย่างนั้นฝั่ง client จะได้ error กว้าง ๆ
  // แทนผลลัพธ์ที่เอาไปแสดงได้
  try {
    await registerUser({ email, password });
  } catch (error) {
    return toFailure(error);
  }

  return { ok: true };
}

function toFailure(error: unknown): RegisterActionResult {
  if (!(error instanceof ApiError)) {
    // ไม่ได้มาจาก layer API: log แค่ชนิด เพราะตัวค่าอาจมี input อยู่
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

  // เอาแค่ status กับ code เพราะ ApiError ไม่มีข้อมูลของ request ติดมา
  console.error(`registerAction: API error ${error.status} ${error.code}`);
  return { ok: false, fieldErrors: {}, formError: FORM_ERROR };
}
