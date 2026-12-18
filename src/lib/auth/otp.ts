import { getStore, newId } from '@/lib/db/store';
import type { Locale, User, UserRole, WorkerProfile } from '@/lib/domain/types';
import { getAdminPhoneAllowlist, getEnv } from '@/lib/env';
import { logStructured, trackAnalyticsEvent } from '@/lib/observability/logger';
import { createSessionToken } from './session';

const OTP_TTL_MS = 5 * 60_000;
const RATE_WINDOW_MS = 15 * 60_000;
const MAX_OTP_PER_PHONE = 5;
const MAX_OTP_PER_IP = 15;

export function normalizeIndianPhone(raw: string): string | null {
  const digits = raw.replace(/[^\d]/g, '');
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return `+91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]\d{9}$/.test(digits.slice(2))) {
    return `+${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0') && /^[6-9]\d{9}$/.test(digits.slice(1))) {
    return `+91${digits.slice(1)}`;
  }
  return null;
}

function checkRateLimit(bucketKey: string, limit: number, nowMs: number): boolean {
  const store = getStore();
  const timestamps = (store.rateLimitBuckets.get(bucketKey) ?? []).filter(
    (t) => nowMs - t < RATE_WINDOW_MS
  );
  if (timestamps.length >= limit) {
    store.rateLimitBuckets.set(bucketKey, timestamps);
    return false;
  }
  timestamps.push(nowMs);
  store.rateLimitBuckets.set(bucketKey, timestamps);
  return true;
}

export function requestPhoneOtp(params: {
  phone: string;
  channel?: 'sms' | 'voice';
  ipAddress?: string;
  nowMs?: number;
}): {
  ok: boolean;
  error?: string;
  normalizedPhone?: string;
  channel?: 'sms' | 'voice';
  resendAfterSeconds?: number;
  devOtpPreview?: string;
} {
  const normalized = normalizeIndianPhone(params.phone);
  if (!normalized) {
    return { ok: false, error: 'Invalid Indian mobile number (10 digits starting 6-9).' };
  }

  const nowMs = params.nowMs ?? Date.now();
  const ip = params.ipAddress ?? '127.0.0.1';
  if (!checkRateLimit(`otp:phone:${normalized}`, MAX_OTP_PER_PHONE, nowMs)) {
    return { ok: false, error: 'Too many OTP requests for this number. Please wait 15 minutes.' };
  }
  if (!checkRateLimit(`otp:ip:${ip}`, MAX_OTP_PER_IP, nowMs)) {
    return { ok: false, error: 'Too many requests from this network. Please wait.' };
  }

  const store = getStore();
  const env = getEnv();
  const channel = params.channel ?? 'sms';
  const code =
    env.KARMEY_OTP_PROVIDER === 'mock'
      ? '123456'
      : String(Math.floor(100000 + Math.random() * 900000));

  store.otpChallenges.set(normalized, {
    phone: normalized,
    code,
    channel,
    expiresAtMs: nowMs + OTP_TTL_MS,
    attempts: 0,
  });

  logStructured('info', 'otp_dispatched', {
    phone: normalized,
    channel,
    provider: env.KARMEY_OTP_PROVIDER,
  });
  trackAnalyticsEvent('otp_sent', undefined, undefined, { channel });

  return {
    ok: true,
    normalizedPhone: normalized,
    channel,
    resendAfterSeconds: 30,
    devOtpPreview: env.KARMEY_OTP_PROVIDER === 'mock' ? code : undefined,
  };
}

export function verifyPhoneOtp(params: {
  phone: string;
  code: string;
  role: UserRole;
  preferredLang?: Locale;
  displayName?: string;
  nowMs?: number;
}): {
  ok: boolean;
  error?: string;
  user?: User;
  token?: string;
} {
  const normalized = normalizeIndianPhone(params.phone);
  if (!normalized) return { ok: false, error: 'Invalid phone number.' };

  if (params.role === 'admin' && !getAdminPhoneAllowlist().has(normalized)) {
    return { ok: false, error: 'Phone is not authorized for admin access.' };
  }

  const store = getStore();
  const challenge = store.otpChallenges.get(normalized);
  const nowMs = params.nowMs ?? Date.now();
  if (!challenge) {
    return { ok: false, error: 'No OTP challenge found. Please request a new OTP.' };
  }
  if (nowMs > challenge.expiresAtMs) {
    store.otpChallenges.delete(normalized);
    return { ok: false, error: 'OTP expired. Please request a new code.' };
  }
  if (challenge.attempts >= 5) {
    return { ok: false, error: 'Too many wrong attempts. Request a new OTP.' };
  }
  if (challenge.code !== params.code.trim()) {
    challenge.attempts += 1;
    return { ok: false, error: 'Incorrect OTP code.' };
  }

  store.otpChallenges.delete(normalized);
  const nowIso = new Date(nowMs).toISOString();

  let user = store.users.find(
    (u) => u.phone === normalized && u.role === params.role && u.status !== 'deleted'
  );
  if (!user) {
    // Also allow existing user with same phone if role matches admin allowlist
    user = {
      id: newId('usr'),
      phone: normalized,
      role: params.role,
      preferredLang: params.preferredLang ?? 'hi',
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    store.users.push(user);

    if (params.role === 'hirer') {
      const hirerId = newId('hir');
      store.hirers.push({
        id: hirerId,
        userId: user.id,
        displayName: params.displayName?.trim() || 'Mumbai Hirer',
        hirerType: 'household',
        primaryLocalityId: 'loc_andheri_west',
        savedWorkerIds: [],
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      store.wallets.set(hirerId, 0);
    }
  } else if (user.status === 'suspended') {
    return { ok: false, error: 'This account is suspended. Contact Karmey support.' };
  }

  trackAnalyticsEvent('otp_verified', user.id, user.role, {});
  const token = createSessionToken(user);
  return { ok: true, user, token };
}

/**
 * Helper Mode (A12): A helper can create a draft worker profile on the worker's behalf,
 * but CANNOT set status='active' until the worker confirms via OTP on the worker's own phone.
 */
export function createHelperDraftWorkerProfile(params: {
  helperUserId: string;
  workerPhone: string;
  fullName: string;
  tradeId: WorkerProfile['tradeId'];
  localityId: string;
  skillIds: string[];
  experienceYears: number | null;
  wageMin: number | null;
  wageMax: number | null;
  preferredLang?: Locale;
}): { ok: boolean; error?: string; worker?: WorkerProfile } {
  const store = getStore();
  const helper = store.users.find((u) => u.id === params.helperUserId);
  if (!helper || (helper.role !== 'helper' && helper.role !== 'admin')) {
    return { ok: false, error: 'Only authorized helpers or admins can create assisted profiles.' };
  }

  const normalizedPhone = normalizeIndianPhone(params.workerPhone);
  if (!normalizedPhone) return { ok: false, error: 'Invalid worker mobile number.' };

  const nowIso = new Date().toISOString();
  let workerUser = store.users.find(
    (u) => u.phone === normalizedPhone && u.role === 'worker' && u.status !== 'deleted'
  );
  if (!workerUser) {
    workerUser = {
      id: newId('usr'),
      phone: normalizedPhone,
      role: 'worker',
      preferredLang: params.preferredLang ?? 'hi',
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    store.users.push(workerUser);
  }

  const worker: WorkerProfile = {
    id: newId('wrk'),
    userId: workerUser.id,
    fullName: params.fullName.trim(),
    tradeId: params.tradeId,
    skillIds: params.skillIds,
    needsReviewSkills: [],
    experienceYears: params.experienceYears,
    wageMin: params.wageMin,
    wageMax: params.wageMax,
    wageUnit: 'day',
    languages: [params.preferredLang ?? 'hi'],
    bioTranscript: '',
    localityId: params.localityId,
    radiusKm: 5,
    availability: {
      daysOfWeek: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
      timeWindows: ['morning', 'afternoon'],
      availableToday: true,
      updatedAt: nowIso,
    },
    status: 'draft', // MUST stay draft until worker OTP confirmation!
    contactOptIn: false,
    whatsappOptIn: false,
    notificationsOptIn: false,
    createdByHelperId: helper.id,
    helperOtpConfirmedAt: null,
    cardSlug: `${params.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  store.workers.push(worker);
  return { ok: true, worker };
}

export function confirmHelperWorkerByOtp(params: {
  workerId: string;
  workerPhone: string;
  otpCode: string;
  consentContact: boolean;
  consentNotifications: boolean;
}): { ok: boolean; error?: string; worker?: WorkerProfile } {
  const store = getStore();
  const worker = store.workers.find((w) => w.id === params.workerId);
  if (!worker) return { ok: false, error: 'Worker profile not found.' };

  const workerUser = store.users.find((u) => u.id === worker.userId);
  const normalized = normalizeIndianPhone(params.workerPhone);
  if (!workerUser || workerUser.phone !== normalized) {
    return { ok: false, error: 'Phone number does not match this worker profile.' };
  }

  const otpCheck = verifyPhoneOtp({
    phone: normalized,
    code: params.otpCode,
    role: 'worker',
  });
  if (!otpCheck.ok) return { ok: false, error: otpCheck.error };

  const nowIso = new Date().toISOString();
  worker.status = 'active';
  worker.contactOptIn = params.consentContact;
  worker.notificationsOptIn = params.consentNotifications;
  worker.helperOtpConfirmedAt = nowIso;
  worker.updatedAt = nowIso;

  store.consents.push({
    id: newId('cns'),
    userId: workerUser.id,
    consentType: 'hirer_contact',
    granted: params.consentContact,
    version: 'v1.0',
    consentedAt: nowIso,
  });

  return { ok: true, worker };
}
