import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionFromCookies } from '@/lib/auth/request-session';
import { getStore } from '@/lib/db/store';

const SavedSchema = z.object({
  workerId: z.string().min(2),
  saved: z.boolean(),
});

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session) return NextResponse.json({ ok: false, error: 'Auth required' }, { status: 401 });
  const store = getStore();
  const hirer =
    store.hirers.find((h) => h.id === session.activeHirerId) ??
    store.hirers.find((h) => h.userId === session.userId);
  if (!hirer) return NextResponse.json({ ok: true, savedWorkers: [] });

  const savedWorkers = store.workers.filter((w) => hirer.savedWorkerIds.includes(w.id));
  return NextResponse.json({ ok: true, savedWorkers });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromCookies();
    if (!session) return NextResponse.json({ ok: false, error: 'Auth required' }, { status: 401 });
    const body = SavedSchema.parse(await req.json());
    const store = getStore();
    const hirer =
      store.hirers.find((h) => h.id === session.activeHirerId) ??
      store.hirers.find((h) => h.userId === session.userId);
    if (!hirer) return NextResponse.json({ ok: false, error: 'Hirer not found' }, { status: 404 });

    if (body.saved) {
      if (!hirer.savedWorkerIds.includes(body.workerId)) {
        hirer.savedWorkerIds.push(body.workerId);
      }
    } else {
      hirer.savedWorkerIds = hirer.savedWorkerIds.filter((id) => id !== body.workerId);
    }

    return NextResponse.json({ ok: true, savedWorkerIds: hirer.savedWorkerIds });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Invalid request' },
      { status: 400 }
    );
  }
}
