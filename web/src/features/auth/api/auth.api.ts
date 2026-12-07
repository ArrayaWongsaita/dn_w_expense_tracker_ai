import 'server-only';

import { api, type ApiSuccess } from '@/lib/api';
import type { LoginResult, User } from '../types';

export interface RegisterUserInput {
  email: string;
  password: string;
}

// Throws ApiError on failure.
export async function registerUser({
  email,
  password,
}: RegisterUserInput): Promise<User> {
  // Pick the fields explicitly so nothing extra (e.g. confirmPassword) is sent.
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

// Throws ApiError on failure; INVALID_CREDENTIALS for an unknown email or a
// wrong password alike.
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

// The signed-in user, from the token lib/api attaches. Throws ApiError on
// failure; UNAUTHENTICATED when there is no token or it is no longer valid.
export async function getMe(): Promise<User> {
  const res = await api.get<ApiSuccess<User>>('/auth/me');

  return res.data.data;
}
