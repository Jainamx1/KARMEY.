import crypto from 'node:crypto';
import { getStore, newId, withLock } from '@/lib/db/store';
import type { CreditTransaction, PaymentOrder } from '@/lib/domain/types';
import { getEnv } from '@/lib/env';
import { logStructured, trackAnalyticsEvent } from '@/lib/observability/logger';

function generateInvoiceNumber(): string {
  const year = new Date().getUTCFullYear();
  const suffix = crypto.randomInt(100000, 999999);
  return `KRM-${year}-${suffix}`;
}

export function createUpiPaymentOrder(params: {
  hirerId: string;
  packId: string;
  idempotencyKey: string;
}): { ok: boolean; error?: string; order?: PaymentOrder } {
  const store = getStore();
  const existing = store.paymentOrders.find(
    (o) => o.idempotencyKey === params.idempotencyKey
  );
  if (existing) {
    return { ok: true, order: existing };
  }

  const hirer = store.hirers.find((h) => h.id === params.hirerId);
  if (!hirer) return { ok: false, error: 'Hirer profile not found.' };

  const pack = store.creditPacks.find((p) => p.id === params.packId && p.isActive);
  if (!pack) return { ok: false, error: 'Credit pack not found or inactive.' };

  const provider = getEnv().KARMEY_PAYMENT_PROVIDER;
  const orderId = newId('ord');
  const providerOrderId = `rzp_${orderId}`;
  const upiIntentUrl = `upi://pay?pa=karmey@icici&pn=Karmey%20Workforce&am=${pack.priceInr}&cu=INR&tr=${providerOrderId}&tn=${encodeURIComponent(pack.nameEn)}`;

  const order: PaymentOrder = {
    id: orderId,
    hirerId: hirer.id,
    packId: pack.id,
    amountInr: pack.priceInr,
    credits: pack.credits,
    provider,
    providerOrderId,
    upiIntentUrl,
    status: 'pending',
    idempotencyKey: params.idempotencyKey,
    invoiceNumber: generateInvoiceNumber(),
    createdAt: new Date().toISOString(),
  };

  store.paymentOrders.push(order);
  return { ok: true, order };
}

/**
 * Server-side payment verification & idempotent credit wallet top-up.
 * Never trusts client-only payment status; validates gateway signature when live.
 */
export async function verifyPaymentOrder(params: {
  orderId: string;
  providerSignature?: string;
  providerPaymentId?: string;
  verifiedByWebhook?: boolean;
}): Promise<{
  ok: boolean;
  error?: string;
  order?: PaymentOrder;
  balanceCredits?: number;
  transaction?: CreditTransaction;
}> {
  return withLock(`payment:${params.orderId}`, () => {
    const store = getStore();
    const env = getEnv();
    const order = store.paymentOrders.find((o) => o.id === params.orderId);
    if (!order) return { ok: false, error: 'Payment order not found.' };

    // Idempotent replay: already verified & credited
    if (order.status === 'paid') {
      const existingTx = store.creditTransactions.find(
        (t) => t.paymentOrderId === order.id && t.txType === 'purchase'
      );
      return {
        ok: true,
        order,
        balanceCredits: store.wallets.get(order.hirerId) ?? 0,
        transaction: existingTx,
      };
    }

    if (env.KARMEY_PAYMENT_PROVIDER === 'razorpay') {
      if (!params.providerSignature || !params.providerPaymentId || !env.RAZORPAY_KEY_SECRET) {
        return { ok: false, error: 'Missing server-side gateway verification signature.' };
      }
      const expected = crypto
        .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
        .update(`${order.providerOrderId}|${params.providerPaymentId}`)
        .digest('hex');
      if (expected !== params.providerSignature) {
        order.status = 'failed';
        return { ok: false, error: 'Gateway signature mismatch.' };
      }
    }

    const nowIso = new Date().toISOString();
    order.status = 'paid';
    order.verifiedAt = nowIso;

    const currentBalance = store.wallets.get(order.hirerId) ?? 0;
    const newBalance = currentBalance + order.credits;
    store.wallets.set(order.hirerId, newBalance);

    const tx: CreditTransaction = {
      id: newId('tx'),
      hirerId: order.hirerId,
      txType: 'purchase',
      creditsDelta: order.credits,
      amountInr: order.amountInr,
      paymentOrderId: order.id,
      idempotencyKey: `purchase:${order.id}`,
      invoiceNumber: order.invoiceNumber,
      note: `UPI pack purchase (${order.credits} credits, invoice ${order.invoiceNumber} — GST format pending CA sign-off)`,
      createdAt: nowIso,
    };
    store.creditTransactions.push(tx);

    const hirer = store.hirers.find((h) => h.id === order.hirerId);
    trackAnalyticsEvent('payment_success', hirer?.userId, 'hirer', {
      credits: order.credits,
      amountInr: order.amountInr,
    });
    logStructured('info', 'payment_verified', {
      orderId: order.id,
      credits: order.credits,
      invoiceNumber: order.invoiceNumber,
    });

    return { ok: true, order, balanceCredits: newBalance, transaction: tx };
  });
}

export function getGstReadyReceipt(orderId: string): {
  invoiceNumber: string;
  orderId: string;
  amountInr: number;
  credits: number;
  status: string;
  sacCodePendingCaConfirmation: string;
  disclaimer: string;
} | null {
  const store = getStore();
  const order = store.paymentOrders.find((o) => o.id === orderId);
  if (!order) return null;
  return {
    invoiceNumber: order.invoiceNumber,
    orderId: order.id,
    amountInr: order.amountInr,
    credits: order.credits,
    status: order.status,
    sacCodePendingCaConfirmation: '998599 (placeholder — confirm with Chartered Accountant)',
    disclaimer: 'Receipt generated by Karmey. Tax/GST compliance pending CA confirmation.',
  };
}
