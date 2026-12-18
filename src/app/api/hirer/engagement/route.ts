import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionFromCookies } from '@/lib/auth/request-session';
import { getStore, newId } from '@/lib/db/store';

const EngagementSchema = z.object({
  jobId: z.string().min(2),
  workerId: z.string().min(2).optional(),
  outcome: z.enum(['discussed', 'hired', 'not_hired', 'completed']),
  ratingEmoji: z.enum(['happy', 'neutral', 'unhappy']).nullable().optional(),
  feedbackNote: z.string().max(300).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromCookies();
    if (!session || (session.role !== 'hirer' && session.role !== 'admin')) {
      return NextResponse.json({ ok: false, error: 'Hirer auth required' }, { status: 401 });
    }
    const body = EngagementSchema.parse(await req.json());
    const store = getStore();
    const hirer =
      store.hirers.find((h) => h.id === session.activeHirerId) ??
      store.hirers.find((h) => h.userId === session.userId);
    const job = store.jobs.find((j) => j.id === body.jobId);
    if (!hirer || !job) {
      return NextResponse.json({ ok: false, error: 'Job or hirer not found' }, { status: 404 });
    }

    const nowIso = new Date().toISOString();
    let engagement = store.engagements.find(
      (e) => e.jobId === job.id && (!body.workerId || e.workerId === body.workerId)
    );
    if (engagement) {
      engagement.outcome = body.outcome;
      if (body.ratingEmoji !== undefined) engagement.ratingEmoji = body.ratingEmoji;
      if (body.feedbackNote !== undefined) engagement.feedbackNote = body.feedbackNote;
      engagement.updatedAt = nowIso;
    } else {
      engagement = {
        id: newId('eng'),
        jobId: job.id,
        hirerId: hirer.id,
        workerId: body.workerId || 'unknown',
        outcome: body.outcome,
        ratingEmoji: body.ratingEmoji ?? null,
        feedbackNote: body.feedbackNote ?? null,
        updatedAt: nowIso,
      };
      store.engagements.push(engagement);
    }

    if (body.outcome === 'hired' || body.outcome === 'completed') {
      job.status = 'hired';
    } else if (body.outcome === 'not_hired') {
      job.status = 'not_hired';
    }
    job.updatedAt = nowIso;

    return NextResponse.json({
      ok: true,
      engagement,
      jobStatus: job.status,
      // Explicitly never expose raw rating as a "verified" badge in MVP
      ratingPubliclyDisplayed: false,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Invalid feedback' },
      { status: 400 }
    );
  }
}
