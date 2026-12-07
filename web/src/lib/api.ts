import 'server-only';

import axios, { isAxiosError } from 'axios';
import { getAccessToken } from './session';

// คุยกับ API เฉพาะเซิร์ฟเวอร์ Next.js เท่านั้น (BFF): ถ้า Client Component
// import โมดูลนี้ build จะพังแทนที่จะปล่อย API_URL รั่วออกไป
const baseURL = process.env.API_URL;

if (!baseURL) {
  throw new Error('API_URL is not set. Copy .env.example to .env.local.');
}

export const api = axios.create({
  baseURL,
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
});

// ทุก request แนบ token ของคนที่ login อยู่ให้เอง features/*/api จึงไม่ต้องยุ่ง
// กับ token เลย อ่าน cookie ของ request ปัจจุบัน API จึงเรียกได้เฉพาะตอนที่
// กำลังจัดการ request อยู่ (ไม่ใช่ใน 'use cache')
api.interceptors.request.use(async (config) => {
  const token = await getAccessToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// รูปแบบ envelope ของ response จาก NestJS API
export interface ApiSuccess<T> {
  data: T;
}

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}

// error ชนิดเดียวที่ layer API โยนออกมา มันไม่เก็บ config ของ request ไว้ body
// ของ request (เช่น password) จึงหลุดไปใน log ผ่านทางนี้ไม่ได้
export class ApiError extends Error {
  constructor(
    // เป็น 0 เมื่อไม่มี response กลับมา (API ล่ม, timeout)
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: ApiErrorDetail[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function toApiError(error: unknown): ApiError {
  if (!isAxiosError<Partial<ApiErrorBody>>(error)) {
    return new ApiError(0, 'UNKNOWN_ERROR', 'Request to the API failed');
  }

  if (!error.response) {
    return new ApiError(0, 'NETWORK_ERROR', 'The API did not respond');
  }

  const { status, data } = error.response;
  const body = data?.error;

  // มีอย่างอื่นตอบมา ไม่ใช่ API (เช่นหน้า HTML error ของ proxy)
  if (typeof body?.code !== 'string') {
    return new ApiError(
      status,
      'UNEXPECTED_RESPONSE',
      `API responded ${status}`,
    );
  }

  return new ApiError(status, body.code, body.message, body.details);
}

api.interceptors.response.use(undefined, (error: unknown) =>
  Promise.reject(toApiError(error)),
);

// แปลง details ของ VALIDATION_ERROR ให้เป็น field ของฟอร์ม โดยเก็บ message แรก
// ของแต่ละ field ไว้ API ตั้งชื่อ field ตาม body ของ request ส่วน detail ของ
// field ที่ฟอร์มไม่มีจะถูกทิ้ง
export function toFieldErrors<F extends string>(
  error: ApiError,
  fields: readonly F[],
): Partial<Record<F, string>> {
  const fieldErrors: Partial<Record<F, string>> = {};

  for (const { field, message } of error.details) {
    if ((fields as readonly string[]).includes(field)) {
      fieldErrors[field as F] ??= message;
    }
  }

  return fieldErrors;
}
