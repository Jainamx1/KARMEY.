import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionFromCookies } from '@/lib/auth/request-session';
import { getStore } from '@/lib/db/store';
import {
  createUpiPaymentOrder,
  getGstReadyReceipt,
  verifyPaymentOrder,
} from '@/lib/payments/service';

const CreditActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('create_order'),
    packId: z.string().min(2),
    idempotencyKey: z.string().min(4).max(120),
  }),
  z.object({
    action: z.literal('verify_order'),
    orderId: z.string().min(2),
    providerSignature: z.string().optional(),
    providerPaymentId: z.string().optional(),
  }),
]);

export async function GET() {
  const session = await getSessionFromCookies();
  const store = getStore();
  const hirer = session
    ? store.hirers.find((h) => h.id === session.activeHirerId) ??
      store.hirers.find((h) => h.userId === session.userId)
    : null;

  const balanceCredits = hirer ? store.wallets.get(hirer.id) ?? 0 : 0;
  const transactions = hirer
    ? store.creditTransactions
        .filter((t) => t.hirerId === hirer.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];
  const orders = hirer
    ? store.paymentOrders
        .filter((o) => o.hirerId === hirer.id)
        .map((o) => ({ ...o, receipt: getGstReadyReceipt(o.id) }))
    : [];

  return NextResponse.json({
    ok: true,
    balanceCredits,
    packs: store.creditPacks.filter((p) => p.isActive),
    transactions,
    orders,
  });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromCookies();
    if (!session || (session.role !== 'hirer' && session.role !== 'admin')) {
      return NextResponse.json(
        { ok: false, error: 'Hirer login required to buy credits.' },
        { status: 401 }
      );
    }

    const store = getStore();
    const hirer =
      store.hirers.find((h) => h.id === session.activeHirerId) ??
      store.hirers.find((h) => h.userId === session.userId);
    if (!hirer) {
      return NextResponse.json({ ok: false, error: 'Hirer not found.' }, { status: 404 });
    }

    const body = CreditActionSchema.parse(await req.json());
    if (body.action === 'create_order') {
      const res = createUpiPaymentOrder({
        hirerId: hirer.id,
        packId: body.packId,
        idempotencyKey: body.idempotencyKey,
      });
      if (!res.ok) return NextResponse.json(res, { status: 400 });
      return NextResponse.json({
        ...res,
        receipt: res.order ? getGstReadyReceipt(res.order.id) : null,
      });
    }

    const verified = await verifyPaymentOrder({
      orderId: body.orderId,
      providerSignature: body.providerSignature,
      providerPaymentId: body.providerPaymentId,
    });
    if (!verified.ok) return NextResponse.json(verified, { status: 400 });
    return NextResponse.json({
      ...verified,
      receipt: verified.order ? getGstReadyReceipt(verified.order.id) : null,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Payment error' },
      { status: 400 }
    );
  }
}
