import { NextResponse } from 'next/server';
import { getSessionFromCookies } from '@/lib/auth/request-session';
import { getStore } from '@/lib/db/store';
import { formatApproxDistance, getLocalityById, haversineKm } from '@/lib/location/geo';

export async function GET() {
  const session = await getSessionFromCookies();
  const store = getStore();

  const worker = session
    ? store.workers.find((w) => w.id === session.activeWorkerId) ??
      store.workers.find((w) => w.userId === session.userId)
    : store.workers[0];

  const workerLoc = worker ? getLocalityById(worker.localityId) : undefined;

  const jobs = store.jobs
    .filter((j) => j.status === 'open' || j.status === 'shortlisted' || j.status === 'unlocked')
    .filter((j) => !worker || j.tradeId === worker.tradeId)
    .map((j) => {
      const jobLoc = getLocalityById(j.localityId);
      const distanceKm =
        workerLoc && jobLoc ? haversineKm(workerLoc, jobLoc) : 2;
      const interested = worker
        ? store.applications.some(
            (a) => a.jobId === j.id && a.workerId === worker.id && a.status === 'interested'
          )
        : false;
      return {
        id: j.id,
        tradeId: j.tradeId,
        title: j.title,
        description: j.description,
        localityId: j.localityId,
        localityName: {
          en: jobLoc?.nameEn ?? j.localityId,
          hi: jobLoc?.nameHi ?? j.localityId,
          mr: jobLoc?.nameMr ?? j.localityId,
        },
        approxDistance: {
          en: formatApproxDistance(distanceKm, 'en'),
          hi: formatApproxDistance(distanceKm, 'hi'),
          mr: formatApproxDistance(distanceKm, 'mr'),
        },
        distanceKm,
        preferredDate: j.preferredDate,
        preferredWindow: j.preferredWindow,
        budgetMin: j.budgetMin,
        budgetMax: j.budgetMax,
        expressedInterest: interested,
      };
    })
    .filter((j) => !worker || j.distanceKm <= worker.radiusKm + 4)
    .sort((a, b) => a.distanceKm - b.distanceKm);

  const unlocks = worker
    ? store.contactUnlocks.filter((u) => u.workerId === worker.id).length
    : 0;

  return NextResponse.json({
    ok: true,
    worker,
    jobs,
    contactRequestsCount: unlocks,
  });
}
