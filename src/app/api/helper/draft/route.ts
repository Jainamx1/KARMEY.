import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  confirmHelperWorkerByOtp,
  createHelperDraftWorkerProfile,
  requestPhoneOtp,
} from '@/lib/auth/otp';
import { getSessionFromCookies } from '@/lib/auth/request-session';

const DraftSchema = z.object({
  action: z.enum(['create_draft', 'send_worker_otp', 'confirm_worker_otp']),
  workerPhone: z.string().min(8).max(20),
  fullName: z.string().min(2).max(80).optional(),
  tradeId: z.enum(['trade_electrician', 'trade_plumber']).optional(),
  localityId: z.string().optional(),
  skillIds: z.array(z.string()).optional(),
  experienceYears: z.number().int().min(0).max(45).nullable().optional(),
  wageMin: z.number().int().min(100).max(5000).nullable().optional(),
  wageMax: z.number().int().min(100).max(5000).nullable().optional(),
  workerId: z.string().optional(),
  otpCode: z.string().optional(),
  consentContact: z.boolean().optional(),
  consentNotifications: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromCookies();
    if (!session || (session.role !== 'helper' && session.role !== 'admin')) {
      return NextResponse.json(
        { ok: false, error: 'Helper or Admin role required' },
        { status: 403 }
      );
    }

    const body = DraftSchema.parse(await req.json());

    if (body.action === 'create_draft') {
      const res = createHelperDraftWorkerProfile({
        helperUserId: session.userId,
        workerPhone: body.workerPhone,
        fullName: body.fullName || 'Worker',
        tradeId: body.tradeId || 'trade_electrician',
        localityId: body.localityId || 'loc_andheri_west',
        skillIds: body.skillIds ?? [],
        experienceYears: body.experienceYears ?? null,
        wageMin: body.wageMin ?? null,
        wageMax: body.wageMax ?? null,
      });
      if (!res.ok) return NextResponse.json(res, { status: 400 });
      return NextResponse.json(res);
    }

    if (body.action === 'send_worker_otp') {
      const otpRes = requestPhoneOtp({ phone: body.workerPhone, channel: 'sms' });
      if (!otpRes.ok) return NextResponse.json(otpRes, { status: 429 });
      return NextResponse.json(otpRes);
    }

    const confirmRes = confirmHelperWorkerByOtp({
      workerId: body.workerId || '',
      workerPhone: body.workerPhone,
      otpCode: body.otpCode || '',
      consentContact: Boolean(body.consentContact),
      consentNotifications: Boolean(body.consentNotifications),
    });
    if (!confirmRes.ok) return NextResponse.json(confirmRes, { status: 400 });
    return NextResponse.json(confirmRes);
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Invalid helper request' },
      { status: 400 }
    );
  }
}
