import { z } from 'zod';

const envSchema = z.object({
  KARMEY_STORAGE_MODE: z.enum(['memory', 'supabase']).default('memory'),
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional().default(''),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional().default(''),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(''),

  KARMEY_STT_PROVIDER: z.enum(['mock', 'google', 'bhashini']).default('mock'),
  GOOGLE_SPEECH_API_KEY: z.string().optional().default(''),
  BHASHINI_API_KEY: z.string().optional().default(''),
  BHASHINI_USER_ID: z.string().optional().default(''),

  KARMEY_LLM_PROVIDER: z.enum(['mock', 'gemini']).default('mock'),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-2.5-flash-lite'),

  KARMEY_OTP_PROVIDER: z.enum(['mock', 'msg91', 'supabase']).default('mock'),
  DLT_ENTITY_ID: z.string().optional().default(''),
  DLT_SENDER_ID: z.string().default('KARMEY'),
  DLT_TEMPLATE_ID_OTP: z.string().optional().default(''),

  KARMEY_PAYMENT_PROVIDER: z.enum(['mock', 'razorpay']).default('mock'),
  RAZORPAY_KEY_ID: z.string().optional().default(''),
  RAZORPAY_KEY_SECRET: z.string().optional().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(''),

  KARMEY_SESSION_SECRET: z
    .string()
    .default('dev-only-change-in-production-karmey-secret-32c'),
  KARMEY_ADMIN_PHONES: z.string().default('+919999900000'),
  KARMEY_AVAILABILITY_STALE_DAYS: z.coerce.number().int().min(1).max(60).default(7),
  KARMEY_JOB_EXPIRY_DAYS: z.coerce.number().int().min(1).max(90).default(14),

  SENTRY_DSN: z.string().optional().default(''),
});

export type KarmeyEnv = z.infer<typeof envSchema>;

let cachedEnv: KarmeyEnv | null = null;

export function getEnv(): KarmeyEnv {
  if (cachedEnv) return cachedEnv;
  cachedEnv = envSchema.parse(process.env);
  return cachedEnv;
}

export function resetEnvCacheForTests(): void {
  cachedEnv = null;
}

export function getAdminPhoneAllowlist(): Set<string> {
  return new Set(
    getEnv()
      .KARMEY_ADMIN_PHONES.split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );
}
