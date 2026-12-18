import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionFromCookies } from '@/lib/auth/request-session';
import { getStore } from '@/lib/db/store';

const AvailabilitySchema = z.object({
  availableToday: z.boolean(),
  daysOfWeek: z.array(z.enum(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'])).optional(),
  timeWindows: z.array(z.enum(['morning', 'afternoon', 'evening', 'flexible'])).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: 'Authentication required' }, { status: 401 });
    }
    const body = AvailabilitySchema.parse(await req.json());
    const store = getStore();
    const worker =
      store.workers.find((w) => w.id === session.activeWorkerId) ??
      store.workers.find((w) => w.userId === session.userId);
    if (!worker) {
      return NextResponse.json({ ok: false, error: 'Worker profile not found' }, { status: 404 });
    }

    const nowIso = new Date().toISOString();
    worker.availability.availableToday = body.availableToday;
    if (body.daysOfWeek) worker.availability.daysOfWeek = body.daysOfWeek;
    if (body.timeWindows) worker.availability.timeWindows = body.timeWindows;
    worker.availability.updatedAt = nowIso;
    worker.updatedAt = nowIso;

    return NextResponse.json({ ok: true, availability: worker.availability });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Invalid availability' },
      { status: 400 }
    );
  }
}
