import 'server-only';

import { api, type ApiSuccess } from '@/lib/api';
import type { LoginResult, User } from '../types';

export interface RegisterUserInput {
  email: string;
  password: string;
}

// โยน ApiError เมื่อล้มเหลว
export async function registerUser({
  email,
  password,
}: RegisterUserInput): Promise<User> {
  // เลือก field มาใส่เองให้ชัด ๆ เพื่อไม่ให้มีอะไรเกิน (เช่น confirmPassword)
  // ถูกส่งไปด้วย
  const res = await api.post<ApiSuccess<User>>('/auth/register', {
    email,
    password,
  });

  return res.data.data;
}

export interface LoginUserInput {
  email: string;
  password: string;
}

// โยน ApiError เมื่อล้มเหลว และเป็น INVALID_CREDENTIALS ทั้งกรณีไม่รู้จักอีเมล
// และกรณีรหัสผ่านผิด
export async function loginUser({
  email,
  password,
}: LoginUserInput): Promise<LoginResult> {
  const res = await api.post<ApiSuccess<LoginResult>>('/auth/login', {
    email,
    password,
  });

  return res.data.data;
}

// ผู้ใช้ที่ login อยู่ ดึงจาก token ที่ lib/api แนบให้ โยน ApiError เมื่อล้มเหลว
// และเป็น UNAUTHENTICATED เมื่อไม่มี token หรือ token ใช้ไม่ได้แล้ว
export async function getMe(): Promise<User> {
  const res = await api.get<ApiSuccess<User>>('/auth/me');

  return res.data.data;
}
