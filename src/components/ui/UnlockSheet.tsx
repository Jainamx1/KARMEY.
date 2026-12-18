'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { Lock, LockOpen, Phone, MessageCircle, X, AlertTriangle } from 'lucide-react';
import { useCapability } from '@/lib/capability/context';
import { useI18n } from '@/lib/i18n/context';
import { Button } from './Button';
import { StepProgress } from './StepProgress';

const PadlockThreeScene = dynamic(
  () => import('@/components/three/PadlockThreeScene'),
  { ssr: false }
);

export interface UnlockableWorker {
  workerId: string;
  fullName: string;
  localityLabel: string;
  maskedPhone: string;
  isUnlocked: boolean;
  unlockId?: string | null;
  revealedContact?: {
    phone: string;
    telHref: string;
    whatsappHref: string | null;
  } | null;
}

export function UnlockSheet({
  open,
  jobId,
  worker,
  balanceCredits,
  onClose,
  onUnlocked,
}: {
  open: boolean;
  jobId: string;
  worker: UnlockableWorker | null;
  balanceCredits: number;
  onClose: () => void;
  onUnlocked: (payload: {
    workerId: string;
    unlockId: string;
    balanceCredits: number;
    revealedContact: { phone: string; telHref: string; whatsappHref: string | null };
  }) => void;
}) {
  const { mode } = useCapability();
  const { t } = useI18n();
  const [step, setStep] = useState<1 | 2 | 3>(worker?.isUnlocked ? 3 : 1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(worker?.revealedContact ?? null);

  if (!open || !worker) return null;

  const isRevealed = Boolean(revealed || worker.revealedContact);
  const contact = revealed ?? worker.revealedContact;

  const handleConfirmUnlock = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/hirer/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workerId: worker.workerId,
          jobId,
          idempotencyKey: `ui:${jobId}:${worker.workerId}`,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not unlock contact.');
        return;
      }
      setRevealed(json.revealedContact);
      setStep(3);
      onUnlocked({
        workerId: worker.workerId,
        unlockId: json.unlock.id,
        balanceCredits: json.balanceCredits,
        revealedContact: json.revealedContact,
      });
    } catch {
      setError('Network error while unlocking. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.hirer.unlockContact}
    >
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] p-6 shadow-2xl space-y-5 border border-[var(--border-subtle)]">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-extrabold text-[var(--text-primary)]">
            {worker.fullName}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.cancel}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-subtle)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <StepProgress
          currentStep={isRevealed ? 3 : step}
          totalSteps={3}
          labels={[t.hirer.unlockStep1, t.hirer.unlockStep2, t.hirer.unlockStep3]}
        />

        {/* Visual padlock moment: lazy 3D in Full mode, crisp SVG in Lite/Static */}
        <div className="flex flex-col items-center justify-center rounded-2xl bg-[var(--bg-subtle)] p-3">
          {mode === 'full' ? (
            <PadlockThreeScene unlocked={isRevealed} />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[var(--bg-surface)] shadow-inner">
              {isRevealed ? (
                <LockOpen className="w-10 h-10 text-[var(--status-success)]" />
              ) : (
                <Lock className="w-10 h-10 text-[var(--accent-spark)]" />
              )}
            </div>
          )}
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-red-500/10 p-3 text-sm font-semibold text-[var(--status-error)]">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!isRevealed && step === 1 && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--text-secondary)]">
              Area: <strong>{worker.localityLabel}</strong> • Payment unlocks direct contact access (not a guarantee of hire). 24h reversal policy applies for wrong numbers.
            </p>
            <Button fullWidth onClick={() => setStep(2)}>
              {t.common.next}
            </Button>
          </div>
        )}

        {!isRevealed && step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] p-4">
              <div>
                <div className="text-xs text-[var(--text-secondary)]">{t.hirer.creditsBalance}</div>
                <div className="text-2xl font-extrabold">{balanceCredits}</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-[var(--text-secondary)]">Cost</div>
                <div className="text-lg font-bold text-[var(--accent-spark)]">1 credit</div>
              </div>
            </div>
            {balanceCredits < 1 ? (
              <a
                href="/hirer/credits"
                className="flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-[var(--accent-spark)] font-bold text-[var(--accent-spark-ink)]"
              >
                {t.hirer.buyCredits} (₹19+)
              </a>
            ) : (
              <Button fullWidth disabled={loading} onClick={handleConfirmUnlock}>
                {loading ? t.common.loading : t.hirer.unlockContact}
              </Button>
            )}
          </div>
        )}

        {isRevealed && contact && (
          <div className="space-y-3">
            <div className="rounded-xl bg-teal-500/10 p-4 text-center">
              <div className="text-xs font-semibold uppercase tracking-wide text-[var(--status-success)]">
                Contact Unlocked
              </div>
              <div className="mt-1 text-2xl font-extrabold tracking-wide text-[var(--text-primary)]">
                {contact.phone}
              </div>
            </div>
            <div className="flex gap-2">
              <a
                href={contact.telHref}
                className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--status-success)] font-bold text-white"
              >
                <Phone className="w-5 h-5" />
                <span>Call Now</span>
              </a>
              {contact.whatsappHref && (
                <a
                  href={contact.whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-[var(--status-success)] font-bold text-[var(--status-success)]"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
