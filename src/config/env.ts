import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL environment variable is required'),
  NEXTAUTH_SECRET: z.string().min(1, 'NEXTAUTH_SECRET is required to sign tokens'),
  NEXTAUTH_URL: z.string().url('NEXTAUTH_URL must be a valid URL').default('http://localhost:3000'),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  SMTP_SERVER: z.string().optional(),
  EMAIL_FROM: z
    .string()
    .email('EMAIL_FROM must be a valid email')
    .default('noreply@statusforge.com'),
});

// Run validation immediately on load
const parseEnv = () => {
  const result = envSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    NEXTAUTH_SECRET:
      process.env.NEXTAUTH_SECRET ||
      (process.env.NODE_ENV === 'development'
        ? 'dev_secret_keys_placeholder_value_32_chars'
        : undefined),
    NEXTAUTH_URL: process.env.NEXTAUTH_URL,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    SMTP_SERVER: process.env.SMTP_SERVER,
    EMAIL_FROM: process.env.EMAIL_FROM,
  });

  if (!result.success) {
    console.error('❌ Invalid environment variables Configuration:', result.error.format());
    throw new Error('Invalid environment configuration. Application will shut down.');
  }

  return result.data;
};

export const env = parseEnv();
