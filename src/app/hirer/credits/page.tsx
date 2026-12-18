'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, QrCode, Receipt, Wallet } from 'lucide-react';
import { HirerNav } from '@/components/nav/HirerNav';
import { TopHeader } from '@/components/nav/TopHeader';
import { Button } from '@/components/ui/Button';
import { Toast } from '@/components/ui/Toast';
import type { CreditPack, CreditTransaction, PaymentOrder } from '@/lib/domain/types';
import { useI18n } from '@/lib/i18n/context';

export default function HirerCreditsPage() {
  const router = useRouter();
  const { t } = useI18n();
  const [balance, setBalance] = useState(0);
  const [packs, setPacks] = useState<CreditPack[]>([]);
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [activeOrder, setActiveOrder] = useState<PaymentOrder | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadCredits = async () => {
    const res = await fetch('/api/hirer/credits');
    const json = await res.json();
    if (json.ok) {
      setBalance(json.balanceCredits ?? 0);
      setPacks(json.packs ?? []);
      setTransactions(json.transactions ?? []);
    }
  };

  useEffect(() => {
    let active = true;
    fetch('/api/hirer/credits')
      .then((r) => r.json())
      .then((json) => {
        if (active && json.ok) {
          setBalance(json.balanceCredits ?? 0);
          setPacks(json.packs ?? []);
          setTransactions(json.transactions ?? []);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const startUpiOrder = async (packId: string) => {
    setLoading(true);
    try {
      const res = await fetch('/api/hirer/credits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_order',
          packId,
          idempotencyKey: `web_${packId}_${Date.now()}`,
        }),
      });
      if (res.status === 401) {
        router.push('/login?role=hirer&next=/hirer/credits');
        return;
      }
      const json = await res.json();
      if (res.ok && json.ok) {
        setActiveOrder(json.order);
      } else {
        setToast(json.error || 'Could not start UPI order');
      }
    } finally {
      setLoading(false);
    }
  };

  const confirmServerPayment = async () => {
    if (!activeOrder) return;
    setLoading(true);
    try {
      const res = await fetch('/api/hirer/credits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify_order',
          orderId: activeOrder.id,
        }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        setActiveOrder(null);
        setToast(`Payment verified! Invoice ${json.order.invoiceNumber}`);
        await loadCredits();
        window.setTimeout(() => setToast(null), 3000);
      } else {
        setToast(json.error || 'Verification failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-dvh flex flex-col overflow-hidden bg-[var(--bg-canvas)]">
      <TopHeader />

      <main className="flex-1 overflow-y-auto w-full mx-auto max-w-2xl px-4 py-6 pb-12 space-y-6">
        {/* Balance Card */}
        <section className="rounded-3xl bg-[var(--bg-navy)] text-white p-6 flex items-center justify-between shadow-md">
          <div>
            <div className="text-sm text-slate-300">{t.hirer.creditsBalance}</div>
            <div className="text-4xl font-extrabold text-amber-300 mt-1">{balance}</div>
            <div className="text-xs text-slate-400 mt-1">
              Prepaid credits • Non-transferable • 24h reversal policy for invalid numbers
            </div>
          </div>
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-amber-300">
            <Wallet className="w-8 h-8" />
          </div>
        </section>

        {/* Pending UPI Intent Checkout */}
        {activeOrder && (
          <section className="rounded-3xl border-2 border-[var(--accent-spark)] bg-[var(--bg-surface)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold flex items-center gap-2">
                <QrCode className="w-5 h-5 text-[var(--accent-spark)]" />
                <span>UPI Checkout — ₹{activeOrder.amountInr}</span>
              </h2>
              <span className="text-xs font-mono text-[var(--text-secondary)]">
                {activeOrder.invoiceNumber}
              </span>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">
              Pay with Google Pay, PhonePe, Paytm, or BHIM. Credits unlock only after server-side verification.
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={activeOrder.upiIntentUrl}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[var(--border-subtle)] px-4 text-sm font-bold"
              >
                Open UPI App
              </a>
              <Button variant="success" disabled={loading} onClick={confirmServerPayment}>
                <CheckCircle2 className="w-4 h-4" />
                <span>Verify Payment (Server)</span>
              </Button>
            </div>
          </section>
        )}

        {/* Credit Packs */}
        <section className="space-y-3">
          <h2 className="text-xl font-extrabold">{t.hirer.buyCredits}</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {packs.map((pack) => (
              <div
                key={pack.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="text-xs font-bold uppercase text-[var(--status-success)]">
                    {pack.credits} {pack.credits === 1 ? 'unlock' : 'unlocks'}
                  </div>
                  <div className="text-xl font-extrabold mt-1">{pack.nameEn}</div>
                  <div className="text-2xl font-extrabold text-[var(--accent-spark-hover)] mt-2">
                    ₹{pack.priceInr}
                  </div>
                </div>
                <Button disabled={loading} onClick={() => startUpiOrder(pack.id)}>
                  Pay ₹{pack.priceInr} (UPI)
                </Button>
              </div>
            ))}
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Note: Receipts include placeholder GST/SAC metadata pending Chartered Accountant confirmation before commercial scale.
          </p>
        </section>

        {/* Transaction History */}
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[var(--text-secondary)]" />
            <span>Credit Ledger</span>
          </h2>
          {transactions.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-sm text-[var(--text-secondary)]">
              Sign in as Hirer to view your credit transactions and invoices.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              {transactions.map((tx) => (
                <div key={tx.id} className="p-4 flex items-center justify-between gap-2 text-sm">
                  <div>
                    <div className="font-bold">{tx.note}</div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      {tx.createdAt.slice(0, 10)} {tx.invoiceNumber ? `• ${tx.invoiceNumber}` : ''}
                    </div>
                  </div>
                  <div
                    className={[
                      'font-extrabold text-base',
                      tx.creditsDelta >= 0 ? 'text-[var(--status-success)]' : 'text-[var(--text-primary)]',
                    ].join(' ')}
                  >
                    {tx.creditsDelta >= 0 ? `+${tx.creditsDelta}` : tx.creditsDelta}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <Toast message={toast} />
      <HirerNav />
    </div>
  );
}
