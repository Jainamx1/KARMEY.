import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromCookies } from '@/lib/auth/request-session';
import { getStore } from '@/lib/db/store';
import { getColdStartSuggestions, matchWorkersForJob } from '@/lib/matching/engine';
import { maskPhone, trackAnalyticsEvent } from '@/lib/observability/logger';

export async function GET(req: NextRequest) {
  const jobId = req.nextUrl.searchParams.get('jobId');
  const radiusParam = req.nextUrl.searchParams.get('radiusKm');
  const radiusOverride = radiusParam ? Number(radiusParam) : undefined;

  const store = getStore();
  const job = jobId ? store.jobs.find((j) => j.id === jobId) : store.jobs[0];
  if (!job) {
    return NextResponse.json({ ok: false, error: 'Job not found' }, { status: 404 });
  }

  const session = await getSessionFromCookies();
  const hirer = session
    ? store.hirers.find((h) => h.id === session.activeHirerId) ??
      store.hirers.find((h) => h.userId === session.userId)
    : null;

  const matches = matchWorkersForJob(job, store.workers, store.users, store.applications, {
    searchRadiusOverrideKm: Number.isFinite(radiusOverride) ? radiusOverride : undefined,
  });

  const coldStart = getColdStartSuggestions(job, store.workers, store.users, store.applications);

  if (session) {
    trackAnalyticsEvent('shortlist_viewed', session.userId, session.role, {
      jobId: job.id,
      matchCount: matches.length,
    });
  }

  const enriched = matches.map((m) => {
    const unlock = hirer
      ? store.contactUnlocks.find(
          (u) => u.hirerId === hirer.id && u.workerId === m.workerId && u.jobId === job.id
        )
      : undefined;
    const worker = store.workers.find((w) => w.id === m.workerId);
    const workerUser = worker ? store.users.find((u) => u.id === worker.userId) : undefined;

    const isUnlocked = Boolean(unlock && unlock.status === 'active');
    return {
      ...m,
      isUnlocked,
      unlockId: unlock?.id ?? null,
      unlockStatus: unlock?.status ?? null,
      unlockedAt: unlock?.unlockedAt ?? null,
      problemReported: Boolean(unlock?.problemReportedAt),
      maskedPhone: maskPhone(workerUser?.phone),
      revealedContact: isUnlocked && workerUser
        ? {
            phone: workerUser.phone,
            telHref: `tel:${workerUser.phone}`,
            whatsappHref: worker?.whatsappOptIn
              ? `https://wa.me/${workerUser.phone.replace('+', '')}`
              : null,
          }
        : null,
    };
  });

  return NextResponse.json({
    ok: true,
    job,
    matches: enriched,
    coldStart,
    balanceCredits: hirer ? store.wallets.get(hirer.id) ?? 0 : 0,
  });
}
