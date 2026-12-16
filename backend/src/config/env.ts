import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const envFile = fileURLToPath(new URL('../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const commaList = z
  .string()
  .transform((value) => value.split(',').map((item) => item.trim()).filter(Boolean))
  .pipe(z.array(z.string()).min(1));

const envSchema = z.object({
  PORT: z.coerce.number().int().default(4000),
  FRONTEND_ORIGIN: commaList.default(['http://localhost:5173']),

  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int().default(3306),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().default(''),
  DB_NAME: z.string().regex(/^\w+$/, 'may only contain letters, numbers and underscores'),
  DB_SSL: z.stringbool().default(false),

  GEMINI_API_KEY: z.string().min(1, 'is empty'),
  GEMINI_MODELS: commaList.default(['gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.8-flash']),

  AMAZON_MARKETPLACES: commaList.default(['amazon.com', 'amazon.in']),
  AMAZON_PROXY_TEMPLATE: z
    .string()
    .refine((value) => value === '' || value.includes('{url}'), 'must contain {url}')
    .default(''),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  const problems = result.error.issues.map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`);
  console.error(`Invalid environment variables (see backend/.env.example):\n${problems.join('\n')}`);
  process.exit(1);
}

export const env = result.data;
