import crypto from 'node:crypto';
import { getStore } from '@/lib/db/store';
import type { User, UserRole } from '@/lib/domain/types';
import { getEnv } from '@/lib/env';

export interface SessionPayload {
  userId: string;
  role: UserRole;
  phone: string;
  activeWorkerId?: string | null;
  activeHirerId?: string | null;
  exp: number;
}

export const SESSION_COOKIE_NAME = 'karmey_session';

function b64urlEncode(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url');
}

function b64urlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function sign(data: string): string {
  return crypto
    .createHmac('sha256', getEnv().KARMEY_SESSION_SECRET)
    .update(data)
    .digest('base64url');
}

export function createSessionToken(
  user: User,
  overrides: { activeWorkerId?: string | null; activeHirerId?: string | null } = {}
): string {
  const store = getStore();
  const worker = store.workers.find((w) => w.userId === user.id);
  const hirer = store.hirers.find((h) => h.userId === user.id);

  const payload: SessionPayload = {
    userId: user.id,
    role: user.role,
    phone: user.phone,
    activeWorkerId: overrides.activeWorkerId ?? worker?.id ?? null,
    activeHirerId: overrides.activeHirerId ?? hirer?.id ?? null,
    exp: Date.now() + 7 * 86_400_000,
  };
  const body = b64urlEncode(JSON.stringify(payload));
  const sig = sign(body);
  return `${body}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = sign(body);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(b64urlDecode(body)) as SessionPayload;
    if (!parsed.userId || !parsed.exp || parsed.exp < Date.now()) return null;
    const store = getStore();
    const user = store.users.find((u) => u.id === parsed.userId);
    if (!user || user.status !== 'active') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getSharedDeviceProfiles(phone: string): {
  workers: Array<{ id: string; fullName: string; status: string }>;
  hirers: Array<{ id: string; displayName: string }>;
} {
  const store = getStore();
  const matchingUserIds = new Set(
    store.users.filter((u) => u.phone === phone && u.status === 'active').map((u) => u.id)
  );
  return {
    workers: store.workers
      .filter((w) => matchingUserIds.has(w.userId))
      .map((w) => ({ id: w.id, fullName: w.fullName, status: w.status })),
    hirers: store.hirers
      .filter((h) => matchingUserIds.has(h.userId))
      .map((h) => ({ id: h.id, displayName: h.displayName })),
  };
}
