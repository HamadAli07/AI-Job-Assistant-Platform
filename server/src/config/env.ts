import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('5000').transform(Number),
  CLIENT_ORIGIN: z.string().url(),

  MONGODB_URI: z.string().min(1),

  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_EXPIRY: z.string().default('15m'),
  JWT_REFRESH_EXPIRY: z.string().default('7d'),

  ADZUNA_APP_ID: z.string().min(1),
  ADZUNA_API_KEY: z.string().min(1),
  ADZUNA_BASE_URL: z.string().url(),

  GROQ_API_KEY: z.string().min(1),
  GROQ_MODEL: z.string().default('llama-3.3-70b-versatile'),

  BCRYPT_SALT_ROUNDS: z.string().default('12').transform(Number),
  COOKIE_SECRET: z.string().min(16),

  JOB_CACHE_TTL_HOURS: z.string().default('6').transform(Number),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('[config] Missing or invalid environment variables:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

// Production safety check: bcrypt rounds must be ≥12 in production.
// Local/E2E may set 10 for speed, but production must use the default 12.
if (parsed.data.NODE_ENV === 'production' && parsed.data.BCRYPT_SALT_ROUNDS < 12) {
  console.error(
    `[config] Refusing to start: BCRYPT_SALT_ROUNDS=${parsed.data.BCRYPT_SALT_ROUNDS} is too low for production. ` +
      `Set BCRYPT_SALT_ROUNDS=12 (or unset to use the default).`,
  );
  process.exit(1);
}

export const env = parsed.data;
