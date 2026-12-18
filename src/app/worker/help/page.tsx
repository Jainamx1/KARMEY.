'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { HelpCircle, PhoneCall, UserPlus } from 'lucide-react';
import { TopHeader } from '@/components/nav/TopHeader';
import { WorkerNav } from '@/components/nav/WorkerNav';
import { Button } from '@/components/ui/Button';
import { SpeakButton } from '@/components/ui/SpeakButton';
import { Toast } from '@/components/ui/Toast';
import { MUMBAI_LOCALITIES } from '@/lib/domain/seed-data';
import type { TradeId } from '@/lib/domain/types';
import { useI18n } from '@/lib/i18n/context';

export default function WorkerHelpPage() {
  const { t } = useI18n();
  const [workerPhone, setWorkerPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [tradeId, setTradeId] = useState<TradeId>('trade_electrician');
  const [localityId, setLocalityId] = useState('loc_andheri_west');
  const [draftWorkerId, setDraftWorkerId] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const createHelperDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/helper/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_draft',
        workerPhone,
        fullName,
        tradeId,
        localityId,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      setToast(json.error || 'Sign in as Helper first.');
      return;
    }
    setDraftWorkerId(json.worker.id);
    await fetch('/api/helper/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'send_worker_otp', workerPhone }),
    });
    setToast('Draft saved. Ask the worker for the OTP on their phone.');
  };

  const confirmWorkerOtp = async () => {
    if (!draftWorkerId) return;
    const res = await fetch('/api/helper/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'confirm_worker_otp',
        workerId: draftWorkerId,
        workerPhone,
        otpCode,
        consentContact: true,
        consentNotifications: true,
      }),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      setToast('Worker profile activated with worker OTP consent!');
      setDraftWorkerId(null);
      setOtpCode('');
    } else {
      setToast(json.error || 'OTP confirmation failed.');
    }
  };

  return (
    <div className="h-dvh flex flex-col overflow-hidden bg-[var(--bg-canvas)]">
      <TopHeader />

      <main className="flex-1 overflow-y-auto w-full mx-auto max-w-lg px-4 py-5 pb-24 space-y-5">
        <div className="flex justify-end">
          <SpeakButton
            compact
            textToSpeak={`${t.worker.navHelp}. ${t.common.talkToSupport}.`}
          />
        </div>
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-[var(--accent-spark)]">
              <HelpCircle className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold">{t.worker.navHelp}</h1>
              <p className="text-sm text-[var(--text-secondary)]">
                Need help? Listen to instructions or ask a volunteer.
              </p>
            </div>
          </div>

          <SpeakButton
            textToSpeak="Karmey par profile banana bilkul muft hai. Mic dabakar apna kaam, anubhav aur Mumbai ilaka bolein."
          />

          <a
            href="tel:+919999900000"
            className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--status-success)] text-lg font-bold text-white"
          >
            <PhoneCall className="w-5 h-5" />
            <span>{t.common.talkToSupport}</span>
          </a>
        </section>

        {/* Helper Mode (A12) */}
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[var(--accent-spark)]" />
              <span>Helper Mode (Assisted Onboarding)</span>
            </h2>
            <Link href="/login?role=helper" className="text-xs font-bold underline">
              Helper Sign-in
            </Link>
          </div>
          <p className="text-sm text-[var(--text-secondary)]">
            {t.worker.helperBadge}. A draft stays inactive until confirmed by the worker’s own phone OTP.
          </p>

          {!draftWorkerId ? (
            <form onSubmit={createHelperDraft} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Worker Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full min-h-[48px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3"
              />
              <input
                type="tel"
                required
                placeholder="Worker Mobile (10 digits)"
                value={workerPhone}
                onChange={(e) => setWorkerPhone(e.target.value)}
                className="w-full min-h-[48px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={tradeId}
                  onChange={(e) => setTradeId(e.target.value as TradeId)}
                  className="min-h-[48px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3"
                >
                  <option value="trade_electrician">Electrician</option>
                  <option value="trade_plumber">Plumber</option>
                </select>
                <select
                  value={localityId}
                  onChange={(e) => setLocalityId(e.target.value)}
                  className="min-h-[48px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3"
                >
                  {MUMBAI_LOCALITIES.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <Button type="submit" fullWidth>
                Create Draft & Send Worker OTP
              </Button>
            </form>
          ) : (
            <div className="space-y-3">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Worker's 6-digit OTP (mock: 123456)"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                className="w-full min-h-[52px] rounded-xl border-2 border-[var(--status-success)] bg-[var(--bg-canvas)] px-4 text-center text-xl font-bold tracking-widest"
              />
              <Button variant="success" fullWidth onClick={confirmWorkerOtp}>
                Confirm Worker Consent & Activate
              </Button>
            </div>
          )}
        </section>
      </main>

      <Toast message={toast} />
      <WorkerNav />
    </div>
  );
}
