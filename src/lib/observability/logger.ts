import crypto from 'node:crypto';
import { getStore, newId } from '@/lib/db/store';
import type { AnalyticsEvent, UserRole } from '@/lib/domain/types';

export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return '******';
  const digits = phone.replace(/\s+/g, '');
  if (digits.length <= 4) return '****';
  const prefix = digits.startsWith('+91') ? '+91' : '';
  const tail = digits.slice(-4);
  return `${prefix}******${tail}`;
}

const SENSITIVE_KEYS = new Set([
  'phone',
  'otp',
  'code',
  'token',
  'secret',
  'password',
  'audiobase64',
  'authorization',
]);

function redactObject(input: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (SENSITIVE_KEYS.has(k.toLowerCase())) {
      out[k] = typeof v === 'string' && k.toLowerCase() === 'phone' ? maskPhone(v) : '[REDACTED]';
    } else if (v && typeof v === 'object' && !Array.isArray(v)) {
      out[k] = redactObject(v as Record<string, unknown>);
    } else {
      out[k] = v;
    }
  }
  return out;
}

export function createRequestId(): string {
  return `req_${crypto.randomUUID().slice(0, 10)}`;
}

export function logStructured(
  level: 'info' | 'warn' | 'error',
  event: string,
  meta: Record<string, unknown> = {},
  requestId: string = createRequestId()
): void {
  const payload = {
    ts: new Date().toISOString(),
    level,
    requestId,
    event,
    meta: redactObject(meta),
  };
  if (process.env.NODE_ENV !== 'test') {
    const line = JSON.stringify(payload);
    if (level === 'error') console.error(line);
    else if (level === 'warn') console.warn(line);
    else console.info(line);
  }
}

export function trackAnalyticsEvent(
  eventName: AnalyticsEvent['eventName'],
  userId?: string,
  role?: UserRole,
  metadata: Record<string, unknown> = {}
): AnalyticsEvent {
  const store = getStore();
  const evt: AnalyticsEvent = {
    id: newId('evt'),
    eventName,
    userId,
    role,
    metadata: redactObject(metadata),
    createdAt: new Date().toISOString(),
  };
  store.analyticsEvents.push(evt);
  return evt;
}
