import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionFromCookies } from '@/lib/auth/request-session';
import { getStore } from '@/lib/db/store';
import { reportUnlockProblem } from '@/lib/unlocks/service';

const ProblemSchema = z.object({
  unlockId: z.string().min(2),
  reason: z.enum([
    'wrong_number',
    'switched_off',
    'worker_unavailable',
    'worker_not_interested',
  ]),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromCookies();
    if (!session || (session.role !== 'hirer' && session.role !== 'admin')) {
      return NextResponse.json({ ok: false, error: 'Hirer auth required' }, { status: 401 });
    }
    const store = getStore();
    const hirer =
      store.hirers.find((h) => h.id === session.activeHirerId) ??
      store.hirers.find((h) => h.userId === session.userId);
    if (!hirer) {
      return NextResponse.json({ ok: false, error: 'Hirer not found' }, { status: 404 });
    }

    const body = ProblemSchema.parse(await req.json());
    const result = await reportUnlockProblem({
      unlockId: body.unlockId,
      hirerId: hirer.id,
      reason: body.reason,
    });

    if (!result.ok) return NextResponse.json(result, { status: 400 });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Invalid report' },
      { status: 400 }
    );
  }
}
