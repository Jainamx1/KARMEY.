import { NextResponse } from 'next/server';
import { getEnv } from '@/lib/env';

export async function GET() {
  const env = getEnv();
  return NextResponse.json({
    ok: true,
    service: 'karmey-api',
    storageMode: env.KARMEY_STORAGE_MODE,
    sttProvider: env.KARMEY_STT_PROVIDER,
    llmProvider: env.KARMEY_LLM_PROVIDER,
    paymentProvider: env.KARMEY_PAYMENT_PROVIDER,
  });
}
