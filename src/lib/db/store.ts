import crypto from 'node:crypto';
import {
  DEFAULT_CREDIT_PACKS,
  MUMBAI_LOCALITIES,
  SKILLS,
  TRADES,
  createSeedData,
} from '@/lib/domain/seed-data';
import type {
  AdminAction,
  AiUsageLog,
  AnalyticsEvent,
  ContactConsent,
  ContactUnlock,
  CreditPack,
  CreditTransaction,
  Engagement,
  HirerProfile,
  Job,
  JobApplication,
  Locality,
  NotificationLog,
  PaymentOrder,
  Report,
  Skill,
  Trade,
  User,
  WorkerProfile,
} from '@/lib/domain/types';

export interface OtpChallenge {
  phone: string;
  code: string;
  channel: 'sms' | 'voice';
  expiresAtMs: number;
  attempts: number;
}

export interface KarmeyStore {
  localities: Locality[];
  trades: Trade[];
  skills: Skill[];
  creditPacks: CreditPack[];
  users: User[];
  workers: WorkerProfile[];
  hirers: HirerProfile[];
  jobs: Job[];
  applications: JobApplication[];
  consents: ContactConsent[];
  wallets: Map<string, number>; // hirerId -> balanceCredits
  paymentOrders: PaymentOrder[];
  contactUnlocks: ContactUnlock[];
  creditTransactions: CreditTransaction[];
  engagements: Engagement[];
  reports: Report[];
  adminActions: AdminAction[];
  aiUsageLogs: AiUsageLog[];
  analyticsEvents: AnalyticsEvent[];
  notificationLogs: NotificationLog[];
  otpChallenges: Map<string, OtpChallenge>;
  rateLimitBuckets: Map<string, number[]>;
}

const globalForStore = globalThis as unknown as {
  __karmeyStore?: KarmeyStore;
  __karmeyLocks?: Map<string, Promise<unknown>>;
};

function createInitialStore(): KarmeyStore {
  const seed = createSeedData();
  const wallets = new Map<string, number>();
  for (const h of seed.hirers) {
    wallets.set(h.id, 3); // Seed hirer starts with 3 demo credits
  }

  const consents: ContactConsent[] = [];
  for (const w of seed.workers) {
    consents.push(
      {
        id: `cns_${w.id}_contact`,
        userId: w.userId,
        consentType: 'hirer_contact',
        granted: w.contactOptIn,
        version: 'v1.0',
        consentedAt: w.createdAt,
      },
      {
        id: `cns_${w.id}_notif`,
        userId: w.userId,
        consentType: 'notifications',
        granted: w.notificationsOptIn,
        version: 'v1.0',
        consentedAt: w.createdAt,
      }
    );
  }

  return {
    localities: [...MUMBAI_LOCALITIES],
    trades: [...TRADES],
    skills: [...SKILLS],
    creditPacks: [...DEFAULT_CREDIT_PACKS],
    users: seed.users,
    workers: seed.workers,
    hirers: seed.hirers,
    jobs: seed.jobs,
    applications: [
      {
        id: 'app_seed_1',
        jobId: 'job_fan_andheri',
        workerId: 'wrk_ramesh',
        status: 'interested',
        createdAt: seed.jobs[0].createdAt,
      },
    ],
    consents,
    wallets,
    paymentOrders: [],
    contactUnlocks: [],
    creditTransactions: [
      {
        id: 'tx_seed_welcome',
        hirerId: 'hir_anita',
        txType: 'admin_adjustment',
        creditsDelta: 3,
        amountInr: 0,
        idempotencyKey: 'seed_welcome_hir_anita',
        note: 'Pilot starter credits',
        createdAt: seed.hirers[0].createdAt,
      },
    ],
    engagements: [],
    reports: [],
    adminActions: [],
    aiUsageLogs: [],
    analyticsEvents: [],
    notificationLogs: [],
    otpChallenges: new Map(),
    rateLimitBuckets: new Map(),
  };
}

export function getStore(): KarmeyStore {
  if (!globalForStore.__karmeyStore) {
    globalForStore.__karmeyStore = createInitialStore();
  }
  return globalForStore.__karmeyStore;
}

export function resetStoreForTests(): KarmeyStore {
  globalForStore.__karmeyStore = createInitialStore();
  globalForStore.__karmeyLocks = new Map();
  return globalForStore.__karmeyStore;
}

/**
 * Serializes critical mutations (credit debits, unlock creation, reversals, webhooks)
 * per resource key so concurrent requests cannot race or double-charge.
 */
export async function withLock<T>(key: string, fn: () => Promise<T> | T): Promise<T> {
  if (!globalForStore.__karmeyLocks) {
    globalForStore.__karmeyLocks = new Map();
  }
  const locks = globalForStore.__karmeyLocks;
  const previous = locks.get(key) ?? Promise.resolve();
  let release!: () => void;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  locks.set(key, previous.then(() => next, () => next));

  await previous.catch(() => undefined);
  try {
    return await fn();
  } finally {
    release();
    if (locks.get(key) === next) {
      locks.delete(key);
    }
  }
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
}
