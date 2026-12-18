import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requestPhoneOtp } from '@/lib/auth/otp';

const RequestSchema = z.object({
  phone: z.string().min(8).max(20),
  channel: z.enum(['sms', 'voice']).optional().default('sms'),
});

export async function POST(req: NextRequest) {
  try {
    const body = RequestSchema.parse(await req.json());
    const ipAddress = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const result = requestPhoneOtp({
      phone: body.phone,
      channel: body.channel,
      ipAddress,
    });
    if (!result.ok) {
      return NextResponse.json({ ok: false, error: result.error }, { status: 429 });
    }
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Invalid request' },
      { status: 400 }
    );
  }
}
