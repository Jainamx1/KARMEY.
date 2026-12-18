import { NextRequest, NextResponse } from 'next/server';
import {
  attachSessionCookie,
  clearSessionCookie,
  getSessionFromCookies,
} from '@/lib/auth/request-session';
import { createSessionToken, getSharedDeviceProfiles } from '@/lib/auth/session';
import { getStore } from '@/lib/db/store';
import { maskPhone } from '@/lib/observability/logger';

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ authenticated: false, session: null });
  }
  const shared = getSharedDeviceProfiles(session.phone);
  return NextResponse.json({
    authenticated: true,
    session: {
      userId: session.userId,
      role: session.role,
      maskedPhone: maskPhone(session.phone),
      activeWorkerId: session.activeWorkerId,
      activeHirerId: session.activeHirerId,
    },
    sharedProfiles: shared,
  });
}

export async function POST(req: NextRequest) {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Not authenticated' }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as {
    switchWorkerId?: string;
    switchHirerId?: string;
  };
  const store = getStore();
  const user = store.users.find((u) => u.id === session.userId);
  if (!user) return NextResponse.json({ ok: false, error: 'User not found' }, { status: 404 });

  const token = createSessionToken(user, {
    activeWorkerId: body.switchWorkerId ?? session.activeWorkerId,
    activeHirerId: body.switchHirerId ?? session.activeHirerId,
  });
  const res = NextResponse.json({ ok: true });
  attachSessionCookie(res, token);
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
