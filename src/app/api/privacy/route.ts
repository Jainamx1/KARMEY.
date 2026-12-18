import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { clearSessionCookie, getSessionFromCookies } from '@/lib/auth/request-session';
import { deleteUserAccount, exportUserData, recordConsent } from '@/lib/privacy/dpdp';

const ConsentSchema = z.object({
  consentType: z.enum(['voice_processing', 'hirer_contact', 'notifications']),
  granted: z.boolean(),
});

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Authentication required' }, { status: 401 });
  }
  const exported = exportUserData(session.userId);
  if (!exported) {
    return NextResponse.json({ ok: false, error: 'User not found' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, export: exported });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: 'Authentication required' }, { status: 401 });
    }
    const body = ConsentSchema.parse(await req.json());
    const entry = recordConsent({
      userId: session.userId,
      consentType: body.consentType,
      granted: body.granted,
    });
    return NextResponse.json({ ok: true, consent: entry });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Invalid consent payload' },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Authentication required' }, { status: 401 });
  }
  const res = deleteUserAccount(session.userId);
  if (!res.ok) return NextResponse.json(res, { status: 404 });
  const response = NextResponse.json({ ok: true, deleted: true });
  clearSessionCookie(response);
  return response;
}
