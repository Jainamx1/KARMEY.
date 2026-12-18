import { NextResponse } from 'next/server';
import { getSessionFromCookies } from '@/lib/auth/request-session';
import { getStore } from '@/lib/db/store';
import { getLocalityById } from '@/lib/location/geo';
import { getColdStartSuggestions, matchWorkersForJob } from '@/lib/matching/engine';
import { maskPhone } from '@/lib/observability/logger';

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session || session.role !== 'admin') {
    return NextResponse.json(
      { ok: false, error: 'Forbidden: Admin role required.' },
      { status: 403 }
    );
  }

  const store = getStore();
  const userMap = new Map(store.users.map((u) => [u.id, u]));

  const workers = store.workers.map((w) => {
    const u = userMap.get(w.userId);
    const loc = getLocalityById(w.localityId);
    return {
      id: w.id,
      userId: w.userId,
      fullName: w.fullName,
      maskedPhone: maskPhone(u?.phone),
      tradeId: w.tradeId,
      localityName: loc?.nameEn ?? w.localityId,
      experienceYears: w.experienceYears,
      status: w.status,
      needsReviewSkills: w.needsReviewSkills,
      createdByHelperId: w.createdByHelperId ?? null,
      availabilityUpdatedAt: w.availability.updatedAt,
    };
  });

  const jobs = store.jobs.map((j) => {
    const matches = matchWorkersForJob(j, store.workers, store.users, store.applications);
    const coldStart = getColdStartSuggestions(j, store.workers, store.users, store.applications);
    const loc = getLocalityById(j.localityId);
    return {
      id: j.id,
      title: j.title,
      tradeId: j.tradeId,
      localityName: loc?.nameEn ?? j.localityId,
      status: j.status,
      matchCount: matches.length,
      demandWithoutSupply: coldStart.demandWithoutSupply,
      createdAt: j.createdAt,
    };
  });

  const pendingReversals = store.contactUnlocks
    .filter((u) => u.problemReportedAt && u.status === 'active')
    .map((u) => ({
      unlockId: u.id,
      hirerId: u.hirerId,
      workerId: u.workerId,
      reason: u.problemReason,
      reportedAt: u.problemReportedAt,
    }));

  const funnelCounts: Record<string, number> = {};
  for (const evt of store.analyticsEvents) {
    funnelCounts[evt.eventName] = (funnelCounts[evt.eventName] ?? 0) + 1;
  }

  const totalAiCostInr = store.aiUsageLogs.reduce(
    (sum, log) => sum + log.estimatedCostInr,
    0
  );

  return NextResponse.json({
    ok: true,
    metrics: {
      totalWorkers: workers.length,
      activeWorkers: workers.filter((w) => w.status === 'active').length,
      totalJobs: jobs.length,
      demandWithoutSupplyJobs: jobs.filter((j) => j.demandWithoutSupply).length,
      totalUnlocks: store.contactUnlocks.length,
      openReports: store.reports.filter((r) => r.status === 'open').length,
      totalAiCostInr: Math.round(totalAiCostInr * 1000) / 1000,
      funnelCounts,
    },
    workers,
    hirers: store.hirers.map((h) => ({
      id: h.id,
      displayName: h.displayName,
      maskedPhone: maskPhone(userMap.get(h.userId)?.phone),
      balanceCredits: store.wallets.get(h.id) ?? 0,
    })),
    jobs,
    pendingReversals,
    reports: store.reports,
    creditPacks: store.creditPacks,
    recentAdminActions: store.adminActions.slice(-20).reverse(),
  });
}
