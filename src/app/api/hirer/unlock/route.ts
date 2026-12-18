import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionFromCookies } from '@/lib/auth/request-session';
import { getStore } from '@/lib/db/store';
import { unlockWorkerContact } from '@/lib/unlocks/service';

const UnlockSchema = z.object({
  workerId: z.string().min(2),
  jobId: z.string().min(2),
  idempotencyKey: z.string().max(120).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromCookies();
    if (!session || (session.role !== 'hirer' && session.role !== 'admin')) {
      return NextResponse.json(
        { ok: false, error: 'Hirer login required to unlock contacts.' },
        { status: 401 }
      );
    }

    const store = getStore();
    const hirer =
      store.hirers.find((h) => h.id === session.activeHirerId) ??
      store.hirers.find((h) => h.userId === session.userId);
    if (!hirer) {
      return NextResponse.json({ ok: false, error: 'Hirer profile not found.' }, { status: 404 });
    }

    const body = UnlockSchema.parse(await req.json());
    const res = await unlockWorkerContact({
      hirerId: hirer.id,
      workerId: body.workerId,
      jobId: body.jobId,
      idempotencyKey: body.idempotencyKey,
    });

    if (!res.ok) {
      const status = res.code === 'INSUFFICIENT_CREDITS' ? 402 : 400;
      return NextResponse.json(res, { status });
    }
    return NextResponse.json(res);
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unlock failed' },
      { status: 400 }
    );
  }
}
