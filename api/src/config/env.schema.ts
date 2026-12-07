import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  PORT: z.coerce.number().int().min(1).max(65535),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN_SECONDS: z.coerce.number().int().positive(),
  // model ของ chat agent บน endpoint แบบ OpenAI-compatible เดียวกับที่
  // คอร์สนี้ใช้
  API_KEY: z.string().min(1),
  BASE_URL: z.url(),
  LLM_MODEL: z.string().min(1),
  // checkpoint มีฐานข้อมูลของตัวเอง ตารางของ agent จึงไม่อยู่ใน Prisma schema
  LANGGRAPH_DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  // origin เดียวที่ chat socket ยอมรับ
  WEB_ORIGIN: z.url(),
});

export type Env = z.infer<typeof envSchema>;
