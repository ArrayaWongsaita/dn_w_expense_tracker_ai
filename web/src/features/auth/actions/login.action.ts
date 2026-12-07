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
      // error ที่ไม่ได้เป็นของ field ไหนเลย แสดงเหนือฟอร์ม
      formError?: string;
    };

const FORM_ERROR = 'เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง';
const INVALID_CREDENTIALS = 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';

// Server Action คือ endpoint สาธารณะ ใครก็เรียกได้โดยไม่ผ่านฟอร์ม input จึงไม่
// ไว้ใจได้ และต้อง validate ซ้ำที่นี่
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

  // ห้าม throw จากตรงนี้เด็ดขาด ไม่อย่างนั้นฝั่ง client จะได้ error กว้าง ๆ
  // แทนผลลัพธ์ที่เอาไปแสดงได้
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
    // ไม่ได้มาจาก layer API: log แค่ชนิด เพราะตัวค่าอาจมี input หรือ token
    // อยู่
    console.error('loginAction: unexpected error', typeof error);
    return { ok: false, fieldErrors: {}, formError: FORM_ERROR };
  }

  // เป็น error ของทั้งฟอร์ม ไม่ใช่ของ email หรือ password: เหมือน API คือไม่
  // บอกว่าอีเมลไหนมีบัญชีอยู่
  if (error.code === 'INVALID_CREDENTIALS') {
    return { ok: false, fieldErrors: {}, formError: INVALID_CREDENTIALS };
  }

  if (error.code === 'VALIDATION_ERROR') {
    const fieldErrors = toFieldErrors(error, ['email', 'password']);

    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, fieldErrors };
    }
  }

  // เอาแค่ status กับ code เพราะ ApiError ไม่มีข้อมูลของ request ติดมา
  console.error(`loginAction: API error ${error.status} ${error.code}`);
  return { ok: false, fieldErrors: {}, formError: FORM_ERROR };
}
