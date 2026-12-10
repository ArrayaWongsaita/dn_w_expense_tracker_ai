import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  PORT: z.coerce.number().int().min(1).max(65535),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN_SECONDS: z.coerce.number().int().positive(),
  // model ของ chat agent บน endpoint แบบ OpenAI-compatible
  API_KEY: z.string().min(1),
  BASE_URL: z.url(),
  LLM_MODEL: z.string().min(1),
  // ฐานข้อมูลที่ PostgresSaver เก็บประวัติแชท แยกจากฐานข้อมูลของ Prisma
  LANGGRAPH_DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

export type Env = z.infer<typeof envSchema>;
