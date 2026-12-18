import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyPhoneOtp } from '@/lib/auth/otp';
import { attachSessionCookie } from '@/lib/auth/request-session';
import { maskPhone } from '@/lib/observability/logger';

const VerifySchema = z.object({
  phone: z.string().min(8).max(20),
  code: z.string().length(6),
  role: z.enum(['worker', 'hirer', 'helper', 'admin']),
  preferredLang: z.enum(['hi', 'mr', 'en']).optional().default('hi'),
  displayName: z.string().max(80).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = VerifySchema.parse(await req.json());
    const result = verifyPhoneOtp(body);
    if (!result.ok || !result.user || !result.token) {
      return NextResponse.json({ ok: false, error: result.error }, { status: 401 });
    }

    const res = NextResponse.json({
      ok: true,
      user: {
        id: result.user.id,
        role: result.user.role,
        preferredLang: result.user.preferredLang,
        maskedPhone: maskPhone(result.user.phone),
      },
    });
    attachSessionCookie(res, result.token);
    return res;
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Invalid request' },
      { status: 400 }
    );
  }
}
