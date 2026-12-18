import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { attachSessionCookie, getSessionFromCookies } from '@/lib/auth/request-session';
import { createSessionToken } from '@/lib/auth/session';
import { getStore, newId } from '@/lib/db/store';
import type { WorkerProfile } from '@/lib/domain/types';
import { sendWorkerNotification } from '@/lib/notifications/service';
import { maskPhone, trackAnalyticsEvent } from '@/lib/observability/logger';
import { recordConsent } from '@/lib/privacy/dpdp';

const SaveWorkerSchema = z.object({
  fullName: z.string().min(2).max(80),
  tradeId: z.enum(['trade_electrician', 'trade_plumber']),
  skillIds: z.array(z.string()).default([]),
  needsReviewSkills: z.array(z.string()).default([]),
  experienceYears: z.number().int().min(0).max(45).nullable(),
  wageMin: z.number().int().min(100).max(5000).nullable(),
  wageMax: z.number().int().min(100).max(5000).nullable(),
  localityId: z.string().min(2),
  radiusKm: z.number().int().min(1).max(30).default(6),
  languages: z.array(z.enum(['hi', 'mr', 'en'])).default(['hi']),
  bioTranscript: z.string().max(1500).default(''),
  daysOfWeek: z.array(z.enum(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'])).default(['mon', 'tue', 'wed', 'thu', 'fri', 'sat']),
  timeWindows: z.array(z.enum(['morning', 'afternoon', 'evening', 'flexible'])).default(['morning', 'afternoon']),
  availableToday: z.boolean().default(true),
  contactOptIn: z.boolean().default(true),
  whatsappOptIn: z.boolean().default(true),
  notificationsOptIn: z.boolean().default(true),
});

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Authentication required' }, { status: 401 });
  }
  const store = getStore();
  const worker =
    store.workers.find((w) => w.id === session.activeWorkerId) ??
    store.workers.find((w) => w.userId === session.userId);
  if (!worker) {
    return NextResponse.json({ ok: true, worker: null, maskedPhone: maskPhone(session.phone) });
  }
  return NextResponse.json({
    ok: true,
    worker,
    maskedPhone: maskPhone(session.phone),
  });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: 'Authentication required' }, { status: 401 });
    }
    const body = SaveWorkerSchema.parse(await req.json());
    const store = getStore();

    if (!store.localities.some((l) => l.id === body.localityId)) {
      return NextResponse.json({ ok: false, error: 'Invalid Mumbai locality ID' }, { status: 400 });
    }

    const nowIso = new Date().toISOString();
    let worker =
      store.workers.find((w) => w.id === session.activeWorkerId) ??
      store.workers.find((w) => w.userId === session.userId);

    if (worker) {
      worker.fullName = body.fullName;
      worker.tradeId = body.tradeId;
      worker.skillIds = body.skillIds;
      worker.needsReviewSkills = body.needsReviewSkills;
      worker.experienceYears = body.experienceYears;
      worker.wageMin = body.wageMin;
      worker.wageMax = body.wageMax ?? body.wageMin;
      worker.localityId = body.localityId;
      worker.radiusKm = body.radiusKm;
      worker.languages = body.languages;
      worker.bioTranscript = body.bioTranscript;
      worker.availability = {
        daysOfWeek: body.daysOfWeek,
        timeWindows: body.timeWindows,
        availableToday: body.availableToday,
        updatedAt: nowIso,
      };
      worker.contactOptIn = body.contactOptIn;
      worker.whatsappOptIn = body.whatsappOptIn;
      worker.notificationsOptIn = body.notificationsOptIn;
      worker.status = 'active';
      worker.updatedAt = nowIso;
    } else {
      worker = {
        id: newId('wrk'),
        userId: session.userId,
        fullName: body.fullName,
        tradeId: body.tradeId,
        skillIds: body.skillIds,
        needsReviewSkills: body.needsReviewSkills,
        experienceYears: body.experienceYears,
        wageMin: body.wageMin,
        wageMax: body.wageMax ?? body.wageMin,
        wageUnit: 'day',
        languages: body.languages,
        bioTranscript: body.bioTranscript,
        localityId: body.localityId,
        radiusKm: body.radiusKm,
        availability: {
          daysOfWeek: body.daysOfWeek,
          timeWindows: body.timeWindows,
          availableToday: body.availableToday,
          updatedAt: nowIso,
        },
        status: 'active',
        contactOptIn: body.contactOptIn,
        whatsappOptIn: body.whatsappOptIn,
        notificationsOptIn: body.notificationsOptIn,
        cardSlug: `${body.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: nowIso,
        updatedAt: nowIso,
      } satisfies WorkerProfile;
      store.workers.push(worker);
    }

    recordConsent({
      userId: session.userId,
      consentType: 'hirer_contact',
      granted: body.contactOptIn,
    });
    recordConsent({
      userId: session.userId,
      consentType: 'notifications',
      granted: body.notificationsOptIn,
    });

    trackAnalyticsEvent('profile_confirmed', session.userId, session.role, {
      tradeId: worker.tradeId,
      localityId: worker.localityId,
    });

    sendWorkerNotification({
      workerId: worker.id,
      eventType: 'profile_confirmed',
      deepLink: '/worker/profile',
    });

    const user = store.users.find((u) => u.id === session.userId)!;
    const token = createSessionToken(user, { activeWorkerId: worker.id });
    const res = NextResponse.json({ ok: true, worker });
    attachSessionCookie(res, token);
    return res;
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Invalid profile payload' },
      { status: 400 }
    );
  }
}
