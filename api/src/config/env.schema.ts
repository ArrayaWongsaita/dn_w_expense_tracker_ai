import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  PORT: z.coerce.number().int().min(1).max(65535),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN_SECONDS: z.coerce.number().int().positive(),
  // The chat agent's model, on the same OpenAI-compatible endpoint the course
  // uses.
  API_KEY: z.string().min(1),
  BASE_URL: z.url(),
  LLM_MODEL: z.string().min(1),
  // Checkpoints get their own database, so the agent's tables stay out of the
  // Prisma schema.
  LANGGRAPH_DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  // The only origin the chat socket accepts.
  WEB_ORIGIN: z.url(),
});

export type Env = z.infer<typeof envSchema>;
