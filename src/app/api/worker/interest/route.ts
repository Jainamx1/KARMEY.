import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionFromCookies } from '@/lib/auth/request-session';
import { getStore, newId } from '@/lib/db/store';

const InterestSchema = z.object({
  jobId: z.string().min(2),
  status: z.enum(['interested', 'withdrawn']).default('interested'),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: 'Authentication required' }, { status: 401 });
    }
    const body = InterestSchema.parse(await req.json());
    const store = getStore();

    const worker =
      store.workers.find((w) => w.id === session.activeWorkerId) ??
      store.workers.find((w) => w.userId === session.userId);
    if (!worker) {
      return NextResponse.json({ ok: false, error: 'Worker profile required' }, { status: 404 });
    }
    const job = store.jobs.find((j) => j.id === body.jobId);
    if (!job) {
      return NextResponse.json({ ok: false, error: 'Job not found' }, { status: 404 });
    }

    const existing = store.applications.find(
      (a) => a.jobId === job.id && a.workerId === worker.id
    );
    if (existing) {
      existing.status = body.status;
    } else {
      store.applications.push({
        id: newId('app'),
        jobId: job.id,
        workerId: worker.id,
        status: body.status,
        createdAt: new Date().toISOString(),
      });
    }

    return NextResponse.json({ ok: true, status: body.status });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Invalid request' },
      { status: 400 }
    );
  }
}
