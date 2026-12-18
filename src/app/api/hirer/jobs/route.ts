import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { extractJobRequirements } from '@/lib/ai/extractor';
import { getSessionFromCookies } from '@/lib/auth/request-session';
import { getStore, newId } from '@/lib/db/store';
import type { Job } from '@/lib/domain/types';
import { getEnv } from '@/lib/env';
import { getLocalityById } from '@/lib/location/geo';
import { getColdStartSuggestions, matchWorkersForJob } from '@/lib/matching/engine';
import { sendWorkerNotification } from '@/lib/notifications/service';
import { trackAnalyticsEvent } from '@/lib/observability/logger';

const CreateJobSchema = z.object({
  mode: z.enum(['parse_only', 'create']).default('create'),
  rawVoiceText: z.string().max(1000).optional(),
  tradeId: z.enum(['trade_electrician', 'trade_plumber']).optional(),
  skillIds: z.array(z.string()).default([]),
  title: z.string().min(3).max(120).optional(),
  description: z.string().max(1000).optional(),
  localityId: z.string().optional(),
  preferredDate: z.string().optional(),
  preferredWindow: z.enum(['morning', 'afternoon', 'evening', 'flexible']).default('morning'),
  budgetMin: z.number().int().min(100).max(50000).nullable().optional(),
  budgetMax: z.number().int().min(100).max(50000).nullable().optional(),
  materialsNote: z.string().max(400).default(''),
});

export async function GET() {
  const session = await getSessionFromCookies();
  const store = getStore();

  const hirer = session
    ? store.hirers.find((h) => h.id === session.activeHirerId) ??
      store.hirers.find((h) => h.userId === session.userId)
    : store.hirers[0];

  const nowMs = Date.now();
  const jobs = store.jobs
    .filter((j) => !hirer || j.hirerId === hirer.id)
    .map((j) => {
      // Auto-expire past expiresAt
      if (j.status === 'open' && new Date(j.expiresAt).getTime() < nowMs) {
        j.status = 'expired';
      }
      const loc = getLocalityById(j.localityId);
      const matches = matchWorkersForJob(j, store.workers, store.users, store.applications);
      const unlocks = store.contactUnlocks.filter((u) => u.jobId === j.id);
      const engagement = store.engagements.find((e) => e.jobId === j.id);
      return {
        ...j,
        localityName: loc
          ? { en: loc.nameEn, hi: loc.nameHi, mr: loc.nameMr }
          : { en: j.localityId, hi: j.localityId, mr: j.localityId },
        matchCount: matches.length,
        unlockCount: unlocks.length,
        engagement,
      };
    });

  return NextResponse.json({
    ok: true,
    hirer,
    balanceCredits: hirer ? store.wallets.get(hirer.id) ?? 0 : 0,
    jobs,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = CreateJobSchema.parse(await req.json());

    if (body.mode === 'parse_only') {
      const parsed = extractJobRequirements(body.rawVoiceText || body.description || '');
      return NextResponse.json({ ok: true, parsed });
    }

    const session = await getSessionFromCookies();
    if (!session || (session.role !== 'hirer' && session.role !== 'admin')) {
      return NextResponse.json(
        { ok: false, error: 'Hirer sign-in required to post a job.' },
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

    const tradeId = body.tradeId ?? 'trade_electrician';
    const localityId = body.localityId ?? hirer.primaryLocalityId;
    if (!getLocalityById(localityId)) {
      return NextResponse.json({ ok: false, error: 'Valid Mumbai locality is required.' }, { status: 400 });
    }

    const now = new Date();
    const expiresAt = new Date(
      now.getTime() + getEnv().KARMEY_JOB_EXPIRY_DAYS * 86_400_000
    ).toISOString();

    const job: Job = {
      id: newId('job'),
      hirerId: hirer.id,
      tradeId,
      skillIds: body.skillIds,
      title:
        body.title?.trim() ||
        (tradeId === 'trade_electrician' ? 'Electrical Work Request' : 'Plumbing Work Request'),
      description: body.description?.trim() || body.rawVoiceText?.trim() || 'Standard trade service required.',
      localityId,
      preferredDate:
        body.preferredDate || new Date(now.getTime() + 86_400_000).toISOString().slice(0, 10),
      preferredWindow: body.preferredWindow,
      budgetMin: body.budgetMin ?? null,
      budgetMax: body.budgetMax ?? body.budgetMin ?? null,
      materialsNote: body.materialsNote,
      status: 'open',
      expiresAt,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    const matches = matchWorkersForJob(job, store.workers, store.users, store.applications);
    if (matches.length > 0) {
      job.status = 'shortlisted';
    }
    store.jobs.unshift(job);

    const coldStart = getColdStartSuggestions(job, store.workers, store.users, store.applications);

    // Notify top 3 matching workers about nearby job
    const jobLoc = getLocalityById(job.localityId);
    for (const m of matches.slice(0, 3)) {
      sendWorkerNotification({
        workerId: m.workerId,
        eventType: 'new_matching_job',
        deepLink: `/worker?job=${job.id}`,
        context: { localityName: jobLoc?.nameEn },
      });
    }

    trackAnalyticsEvent('job_posted', session.userId, session.role, {
      tradeId: job.tradeId,
      localityId: job.localityId,
      matchCount: matches.length,
    });

    return NextResponse.json({
      ok: true,
      job,
      matches,
      coldStart,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Invalid job payload' },
      { status: 400 }
    );
  }
}
