import 'server-only';

import axios, { isAxiosError } from 'axios';
import { getAccessToken } from './session';

// Only the Next.js server talks to the API (BFF): a Client Component that
// imports this module fails the build instead of leaking API_URL.
const baseURL = process.env.API_URL;

if (!baseURL) {
  throw new Error('API_URL is not set. Copy .env.example to .env.local.');
}

export const api = axios.create({
  baseURL,
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
});

// Every request carries the signed-in user's token, so features/*/api never
// handle it. Reads the request's cookies, so the API can only be called while
// handling a request (not inside 'use cache').
api.interceptors.request.use(async (config) => {
  const token = await getAccessToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Response envelopes of the NestJS API.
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

// The only error the API layer throws. It holds no request config, so the
// request body (e.g. a password) can't end up in logs through it.
export class ApiError extends Error {
  constructor(
    // 0 when no response arrived (API down, timeout).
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

  // Something other than the API answered (e.g. a proxy's HTML error page).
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

// Maps the details of a VALIDATION_ERROR to a form's fields, keeping the first
// message per field. The API names fields after the request body; details for
// fields the form doesn't have are dropped.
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
