import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionFromCookies } from '@/lib/auth/request-session';
import { getStore, newId } from '@/lib/db/store';
import { resolveReversalAdmin } from '@/lib/unlocks/service';

const AdminActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('resolve_reversal'),
    unlockId: z.string().min(2),
    approve: z.boolean(),
    reason: z.string().min(2).max(200),
  }),
  z.object({
    action: z.literal('toggle_user_status'),
    userId: z.string().min(2),
    status: z.enum(['active', 'suspended']),
    reason: z.string().min(2).max(200),
  }),
  z.object({
    action: z.literal('adjust_credits'),
    hirerId: z.string().min(2),
    creditsDelta: z.number().int().min(-20).max(50),
    reason: z.string().min(2).max(200),
  }),
  z.object({
    action: z.literal('update_pack'),
    packId: z.string().min(2),
    priceInr: z.number().int().min(1).max(5000),
    isActive: z.boolean(),
    reason: z.string().min(2).max(200),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromCookies();
    if (!session || session.role !== 'admin') {
      return NextResponse.json(
        { ok: false, error: 'Forbidden: Admin role required.' },
        { status: 403 }
      );
    }

    const body = AdminActionSchema.parse(await req.json());
    const store = getStore();
    const nowIso = new Date().toISOString();

    if (body.action === 'resolve_reversal') {
      const res = await resolveReversalAdmin({
        unlockId: body.unlockId,
        adminUserId: session.userId,
        approve: body.approve,
        note: body.reason,
      });
      if (!res.ok) return NextResponse.json(res, { status: 400 });
      return NextResponse.json(res);
    }

    if (body.action === 'toggle_user_status') {
      const user = store.users.find((u) => u.id === body.userId);
      if (!user) return NextResponse.json({ ok: false, error: 'User not found' }, { status: 404 });
      user.status = body.status;
      user.updatedAt = nowIso;
      for (const w of store.workers) {
        if (w.userId === user.id) {
          w.status = body.status === 'suspended' ? 'suspended' : 'active';
          w.updatedAt = nowIso;
        }
      }
      store.adminActions.push({
        id: newId('adm'),
        adminUserId: session.userId,
        actionType: `user_${body.status}`,
        targetType: 'user',
        targetId: user.id,
        reason: body.reason,
        metadata: {},
        createdAt: nowIso,
      });
      return NextResponse.json({ ok: true });
    }

    if (body.action === 'adjust_credits') {
      const hirer = store.hirers.find((h) => h.id === body.hirerId);
      if (!hirer) return NextResponse.json({ ok: false, error: 'Hirer not found' }, { status: 404 });
      const prev = store.wallets.get(hirer.id) ?? 0;
      const next = Math.max(0, prev + body.creditsDelta);
      store.wallets.set(hirer.id, next);
      store.creditTransactions.push({
        id: newId('tx'),
        hirerId: hirer.id,
        txType: 'admin_adjustment',
        creditsDelta: body.creditsDelta,
        amountInr: 0,
        idempotencyKey: `adm_adj_${newId('k')}`,
        note: `Admin adjustment: ${body.reason}`,
        createdAt: nowIso,
      });
      store.adminActions.push({
        id: newId('adm'),
        adminUserId: session.userId,
        actionType: 'credit_adjustment',
        targetType: 'hirer',
        targetId: hirer.id,
        reason: body.reason,
        metadata: { creditsDelta: body.creditsDelta, newBalance: next },
        createdAt: nowIso,
      });
      return NextResponse.json({ ok: true, balanceCredits: next });
    }

    const pack = store.creditPacks.find((p) => p.id === body.packId);
    if (!pack) return NextResponse.json({ ok: false, error: 'Pack not found' }, { status: 404 });
    pack.priceInr = body.priceInr;
    pack.isActive = body.isActive;
    store.adminActions.push({
      id: newId('adm'),
      adminUserId: session.userId,
      actionType: 'pack_updated',
      targetType: 'credit_pack',
      targetId: pack.id,
      reason: body.reason,
      metadata: { priceInr: pack.priceInr, isActive: pack.isActive },
      createdAt: nowIso,
    });
    return NextResponse.json({ ok: true, pack });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Invalid admin action' },
      { status: 400 }
    );
  }
}
