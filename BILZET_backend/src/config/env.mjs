import dotenv from 'dotenv';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '../../');

// Ensure .env is loaded from backend root or current directory
dotenv.config({ path: path.join(backendRoot, '.env') });
dotenv.config();

const isProd = process.env.NODE_ENV === 'production';
const ephemeralDevJwtSecret = !isProd ? crypto.randomBytes(32).toString('hex') : undefined;
const ephemeralDevRefreshSecret = !isProd ? crypto.randomBytes(32).toString('hex') : undefined;

const cleanEnvStr = (val) => {
  if (val == null) return '';
  return String(val).trim().replace(/^["']|["']$/g, '');
};

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().transform((val) => parseInt(val, 10)).default('5000'),
  DATABASE_URL: z.string().optional().default(''),
  JWT_SECRET: z
    .string()
    .optional()
    .transform((val) => {
      const clean = cleanEnvStr(val);
      if (clean.length >= 32) return clean;
      return ephemeralDevJwtSecret || '';
    }),
  JWT_EXPIRES_IN: z.string().default('7d'),
  JWT_REFRESH_SECRET: z
    .string()
    .optional()
    .transform((val) => {
      const clean = cleanEnvStr(val);
      if (clean.length >= 32) return clean;
      return ephemeralDevRefreshSecret || '';
    }),
  JWT_REFRESH_EXPIRES_IN: z.string().default('30d'),
  FRONTEND_URL: z
    .string()
    .optional()
    .transform((val) => {
      const clean = cleanEnvStr(val);
      if (clean) return clean;
      return process.env.NODE_ENV === 'production' ? 'https://bilzet.in' : 'http://localhost:5173';
    }),
  ALLOWED_ORIGINS: z.string().optional().default(''),
  SUPER_ADMIN_CLERK_ID: z.string().optional().default(''),
  CLERK_SECRET_KEY: z.string().optional().transform(cleanEnvStr),
  CLERK_PUBLISHABLE_KEY: z.string().optional().transform((val) =>
    cleanEnvStr(val || process.env.VITE_CLERK_PUBLISHABLE_KEY)
  ),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.string().optional().default('587'),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  SMTP_SECURE: z.string().optional().default('false'),
  SMTP_FROM: z.string().optional().default('no-reply@bilzet.in'),
  ALLOW_MOCK_EMAIL: z.string().optional().default('false'),
  RAZORPAY_KEY_ID: z.string().optional().transform(cleanEnvStr),
  RAZORPAY_KEY_SECRET: z.string().optional().transform(cleanEnvStr),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().transform(cleanEnvStr),
  RAZORPAY_PRO_PLAN_ID: z.string().optional().default(''),
  RAZORPAY_PREMIUM_PLAN_ID: z.string().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.format());
  process.exit(1);
}

// Fail safely in production when required secrets or configuration are missing
if (parsed.data.NODE_ENV === 'production') {
  const missing = [];
  if (!parsed.data.DATABASE_URL) missing.push('DATABASE_URL');
  if (!parsed.data.JWT_SECRET || parsed.data.JWT_SECRET.length < 32) missing.push('JWT_SECRET (>= 32 chars)');
  if (!parsed.data.JWT_REFRESH_SECRET || parsed.data.JWT_REFRESH_SECRET.length < 32) {
    missing.push('JWT_REFRESH_SECRET (>= 32 chars)');
  }
  if (!parsed.data.CLERK_SECRET_KEY) missing.push('CLERK_SECRET_KEY');
  if (!parsed.data.CLERK_PUBLISHABLE_KEY) missing.push('CLERK_PUBLISHABLE_KEY');

  if (missing.length > 0) {
    console.error(`[Security Config Error] Missing required production environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }

  if (parsed.data.CLERK_SECRET_KEY.startsWith('sk_test_')) {
    console.warn('[Clerk Config Warning] CLERK_SECRET_KEY is using a development test key (sk_test_...) in production.');
  }
  if (parsed.data.CLERK_PUBLISHABLE_KEY.startsWith('pk_test_')) {
    console.warn('[Clerk Config Warning] CLERK_PUBLISHABLE_KEY is using a development test key (pk_test_...) in production.');
  }
} else if (parsed.data.NODE_ENV === 'development') {
  const secretKey = parsed.data.CLERK_SECRET_KEY;
  const pubKey = parsed.data.CLERK_PUBLISHABLE_KEY;
  if (secretKey?.startsWith('sk_live_') && pubKey?.startsWith('pk_test_')) {
    console.warn('[Clerk Config Warning] Key mismatch: CLERK_SECRET_KEY is live (sk_live_...) but CLERK_PUBLISHABLE_KEY is test (pk_test_...).');
  } else if (secretKey?.startsWith('sk_test_') && pubKey?.startsWith('pk_live_')) {
    console.warn('[Clerk Config Warning] Key mismatch: CLERK_SECRET_KEY is test (sk_test_...) but CLERK_PUBLISHABLE_KEY is live (pk_live_...).');
  }
}

export const env = parsed.data;
export default env;
