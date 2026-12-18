import { getStore, newId, withLock } from '@/lib/db/store';
import type {
  ContactUnlock,
  CreditTransaction,
  UnlockProblemReason,
} from '@/lib/domain/types';
import { sendWorkerNotification } from '@/lib/notifications/service';
import { logStructured, trackAnalyticsEvent } from '@/lib/observability/logger';

const DAILY_HIRER_UNLOCK_CAP = 15;
const HOURLY_SCRAPE_ANOMALY_THRESHOLD = 10;
const PROBLEM_WINDOW_MS = 24 * 3600_000;
const MAX_AUTO_REVERSALS_30D = 3;

export interface UnlockContactResult {
  ok: boolean;
  error?: string;
  code?:
    | 'NOT_FOUND'
    | 'WORKER_UNAVAILABLE'
    | 'INSUFFICIENT_CREDITS'
    | 'DAILY_CAP_REACHED';
  unlock?: ContactUnlock;
  balanceCredits?: number;
  revealedContact?: {
    phone: string;
    telHref: string;
    whatsappHref: string | null;
  };
}

export async function unlockWorkerContact(params: {
  hirerId: string;
  workerId: string;
  jobId: string;
  idempotencyKey?: string;
}): Promise<UnlockContactResult> {
  // Serialize per hirer wallet + (hirer, worker, job) pair so concurrent double-clicks cannot double-charge
  return withLock(`wallet:${params.hirerId}`, async () => {
    const store = getStore();
    const hirer = store.hirers.find((h) => h.id === params.hirerId);
    const worker = store.workers.find((w) => w.id === params.workerId);
    const job = store.jobs.find((j) => j.id === params.jobId);

    if (!hirer || !worker || !job) {
      return { ok: false, error: 'Hirer, worker, or job not found.', code: 'NOT_FOUND' };
    }

    const workerUser = store.users.find((u) => u.id === worker.userId);
    if (worker.status !== 'active' || !workerUser || workerUser.status !== 'active') {
      return { ok: false, error: 'Worker profile is not active.', code: 'WORKER_UNAVAILABLE' };
    }
    if (!worker.contactOptIn) {
      return {
        ok: false,
        error: 'Worker has not consented to contact sharing.',
        code: 'WORKER_UNAVAILABLE',
      };
    }

    // Idempotent check: already unlocked for same job/worker/hirer or same idempotencyKey
    const existing = store.contactUnlocks.find(
      (u) =>
        (params.idempotencyKey && u.idempotencyKey === params.idempotencyKey) ||
        (u.hirerId === hirer.id &&
          u.workerId === worker.id &&
          u.jobId === job.id &&
          u.status === 'active')
    );
    if (existing) {
      return {
        ok: true,
        unlock: existing,
        balanceCredits: store.wallets.get(hirer.id) ?? 0,
        revealedContact: {
          phone: workerUser.phone,
          telHref: `tel:${workerUser.phone}`,
          whatsappHref: worker.whatsappOptIn
            ? `https://wa.me/${workerUser.phone.replace('+', '')}`
            : null,
        },
      };
    }

    // Daily unlock cap & scraping anomaly detection (A8)
    const now = Date.now();
    const todayPrefix = new Date(now).toISOString().slice(0, 10);
    const hirerUnlocksToday = store.contactUnlocks.filter(
      (u) => u.hirerId === hirer.id && u.unlockedAt.startsWith(todayPrefix)
    );
    if (hirerUnlocksToday.length >= DAILY_HIRER_UNLOCK_CAP) {
      return {
        ok: false,
        error: 'Daily contact unlock limit reached. Contact support if you are hiring in bulk.',
        code: 'DAILY_CAP_REACHED',
      };
    }

    const recentHourUnlocks = store.contactUnlocks.filter(
      (u) =>
        u.hirerId === hirer.id && now - new Date(u.unlockedAt).getTime() < 3600_000
    );
    if (recentHourUnlocks.length >= HOURLY_SCRAPE_ANOMALY_THRESHOLD) {
      store.reports.push({
        id: newId('rep'),
        reporterUserId: hirer.userId,
        targetType: 'hirer',
        targetId: hirer.id,
        reason: 'Automated anomaly flag: high-velocity contact unlocks (>=10/hr).',
        status: 'open',
        createdAt: new Date(now).toISOString(),
      });
    }

    const balance = store.wallets.get(hirer.id) ?? 0;
    if (balance < 1) {
      return {
        ok: false,
        error: 'Insufficient credits. Please buy a credit pack to unlock this contact.',
        code: 'INSUFFICIENT_CREDITS',
        balanceCredits: balance,
      };
    }

    trackAnalyticsEvent('unlock_started', hirer.userId, 'hirer', {
      jobId: job.id,
      workerId: worker.id,
    });

    const nowIso = new Date(now).toISOString();
    const unlockId = newId('unl');
    const idemKey =
      params.idempotencyKey || `unlock:${hirer.id}:${worker.id}:${job.id}`;

    const unlock: ContactUnlock = {
      id: unlockId,
      hirerId: hirer.id,
      workerId: worker.id,
      jobId: job.id,
      creditsSpent: 1,
      status: 'active',
      idempotencyKey: idemKey,
      unlockedAt: nowIso,
    };

    const newBalance = balance - 1;
    store.wallets.set(hirer.id, newBalance);
    store.contactUnlocks.push(unlock);

    const tx: CreditTransaction = {
      id: newId('tx'),
      hirerId: hirer.id,
      txType: 'unlock_debit',
      creditsDelta: -1,
      amountInr: 0,
      unlockId: unlock.id,
      idempotencyKey: `debit:${unlock.id}`,
      note: `Unlocked contact for ${worker.fullName}`,
      createdAt: nowIso,
    };
    store.creditTransactions.push(tx);

    if (job.status === 'open' || job.status === 'shortlisted') {
      job.status = 'unlocked';
      job.updatedAt = nowIso;
    }

    store.engagements.push({
      id: newId('eng'),
      jobId: job.id,
      hirerId: hirer.id,
      workerId: worker.id,
      unlockId: unlock.id,
      outcome: 'discussed',
      updatedAt: nowIso,
    });

    sendWorkerNotification({
      workerId: worker.id,
      eventType: 'contact_unlocked',
      deepLink: `/worker?job=${job.id}`,
    });

    logStructured('info', 'contact_unlocked', {
      unlockId: unlock.id,
      hirerId: hirer.id,
      workerId: worker.id,
    });

    return {
      ok: true,
      unlock,
      balanceCredits: newBalance,
      revealedContact: {
        phone: workerUser.phone,
        telHref: `tel:${workerUser.phone}`,
        whatsappHref: worker.whatsappOptIn
          ? `https://wa.me/${workerUser.phone.replace('+', '')}`
          : null,
      },
    };
  });
}

export async function reportUnlockProblem(params: {
  unlockId: string;
  hirerId: string;
  reason: UnlockProblemReason;
  nowMs?: number;
}): Promise<{
  ok: boolean;
  error?: string;
  resolution?: 'auto_reversed' | 'queued_for_admin';
  balanceCredits?: number;
}> {
  return withLock(`reversal:${params.unlockId}`, () => {
    const store = getStore();
    const unlock = store.contactUnlocks.find(
      (u) => u.id === params.unlockId && u.hirerId === params.hirerId
    );
    if (!unlock) return { ok: false, error: 'Unlock record not found.' };

    // Idempotent check: already reversed or already reported
    if (unlock.status === 'reversed_auto' || unlock.status === 'reversed_admin') {
      return {
        ok: true,
        resolution: 'auto_reversed',
        balanceCredits: store.wallets.get(params.hirerId) ?? 0,
      };
    }
    if (unlock.problemReportedAt) {
      return {
        ok: true,
        resolution: 'queued_for_admin',
        balanceCredits: store.wallets.get(params.hirerId) ?? 0,
      };
    }

    const nowMs = params.nowMs ?? Date.now();
    if (nowMs - new Date(unlock.unlockedAt).getTime() > PROBLEM_WINDOW_MS) {
      return {
        ok: false,
        error: 'The 24-hour window to report a problem with this contact has expired.',
      };
    }

    const nowIso = new Date(nowMs).toISOString();
    unlock.problemReportedAt = nowIso;
    unlock.problemReason = params.reason;

    const worker = store.workers.find((w) => w.id === unlock.workerId);
    const workerWithdrewConsent = worker ? !worker.contactOptIn : false;

    const thirtyDaysAgo = nowMs - 30 * 86_400_000;
    const recentAutoReversals = store.contactUnlocks.filter(
      (u) =>
        u.hirerId === params.hirerId &&
        u.status === 'reversed_auto' &&
        u.resolvedAt &&
        new Date(u.resolvedAt).getTime() >= thirtyDaysAgo
    ).length;

    const qualifiesAuto =
      (params.reason === 'wrong_number' || workerWithdrewConsent) &&
      recentAutoReversals < MAX_AUTO_REVERSALS_30D;

    if (qualifiesAuto) {
      unlock.status = 'reversed_auto';
      unlock.resolvedAt = nowIso;
      const newBalance = (store.wallets.get(params.hirerId) ?? 0) + unlock.creditsSpent;
      store.wallets.set(params.hirerId, newBalance);

      store.creditTransactions.push({
        id: newId('tx'),
        hirerId: params.hirerId,
        txType: 'reversal_auto',
        creditsDelta: unlock.creditsSpent,
        amountInr: 0,
        unlockId: unlock.id,
        idempotencyKey: `reversal:${unlock.id}`,
        note: `Automatic credit reversal (${params.reason})`,
        createdAt: nowIso,
      });

      return { ok: true, resolution: 'auto_reversed', balanceCredits: newBalance };
    }

    // Queue for admin review
    const hirer = store.hirers.find((h) => h.id === params.hirerId);
    store.reports.push({
      id: newId('rep'),
      reporterUserId: hirer?.userId ?? params.hirerId,
      targetType: 'unlock',
      targetId: unlock.id,
      reason: `Contact problem reported: ${params.reason}`,
      status: 'open',
      createdAt: nowIso,
    });

    return {
      ok: true,
      resolution: 'queued_for_admin',
      balanceCredits: store.wallets.get(params.hirerId) ?? 0,
    };
  });
}

export async function resolveReversalAdmin(params: {
  unlockId: string;
  adminUserId: string;
  approve: boolean;
  note: string;
}): Promise<{ ok: boolean; error?: string; balanceCredits?: number }> {
  return withLock(`reversal:${params.unlockId}`, () => {
    const store = getStore();
    const admin = store.users.find(
      (u) => u.id === params.adminUserId && u.role === 'admin' && u.status === 'active'
    );
    if (!admin) return { ok: false, error: 'Unauthorized: admin role required.' };

    const unlock = store.contactUnlocks.find((u) => u.id === params.unlockId);
    if (!unlock) return { ok: false, error: 'Unlock record not found.' };

    if (unlock.status === 'reversed_auto' || unlock.status === 'reversed_admin') {
      return {
        ok: true,
        balanceCredits: store.wallets.get(unlock.hirerId) ?? 0,
      };
    }

    const nowIso = new Date().toISOString();
    unlock.resolvedAt = nowIso;

    if (params.approve) {
      unlock.status = 'reversed_admin';
      const newBalance = (store.wallets.get(unlock.hirerId) ?? 0) + unlock.creditsSpent;
      store.wallets.set(unlock.hirerId, newBalance);
      store.creditTransactions.push({
        id: newId('tx'),
        hirerId: unlock.hirerId,
        txType: 'reversal_admin',
        creditsDelta: unlock.creditsSpent,
        amountInr: 0,
        unlockId: unlock.id,
        idempotencyKey: `reversal:${unlock.id}`,
        note: `Admin reversal approved: ${params.note}`,
        createdAt: nowIso,
      });
    }

    for (const r of store.reports) {
      if (r.targetType === 'unlock' && r.targetId === unlock.id) {
        r.status = params.approve ? 'resolved' : 'dismissed';
      }
    }

    store.adminActions.push({
      id: newId('adm'),
      adminUserId: admin.id,
      actionType: params.approve ? 'unlock_reversal_approved' : 'unlock_reversal_rejected',
      targetType: 'unlock',
      targetId: unlock.id,
      reason: params.note,
      metadata: { hirerId: unlock.hirerId },
      createdAt: nowIso,
    });

    return { ok: true, balanceCredits: store.wallets.get(unlock.hirerId) ?? 0 };
  });
}
