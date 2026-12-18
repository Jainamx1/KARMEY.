'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { m } from 'framer-motion';
import {
  AlertTriangle,
  Award,
  Check,
  Droplets,
  IndianRupee,
  MapPin,
  Minus,
  Plus,
  QrCode,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { TopHeader } from '@/components/nav/TopHeader';
import { WorkerNav } from '@/components/nav/WorkerNav';
import { BigChoiceCard } from '@/components/ui/BigChoiceCard';
import { Button } from '@/components/ui/Button';
import { SpeakButton } from '@/components/ui/SpeakButton';
import { StepProgress } from '@/components/ui/StepProgress';
import { VoiceRecorder } from '@/components/ui/VoiceRecorder';
import type { WorkerVoiceExtraction } from '@/lib/ai/extractor';
import { MUMBAI_LOCALITIES, SKILLS } from '@/lib/domain/seed-data';
import type { TradeId } from '@/lib/domain/types';
import { useI18n } from '@/lib/i18n/context';

interface DraftState {
  step: 1 | 2 | 3 | 4 | 5;
  consentVoice: boolean;
  consentContact: boolean;
  consentNotifications: boolean;
  fullName: string;
  transcript: string;
  tradeId: TradeId | null;
  skillIds: string[];
  needsReviewSkills: string[];
  experienceYears: number;
  wageMin: number;
  localityId: string | null;
  confidenceMap: {
    trade: number;
    experience: number;
    wage: number;
    locality: number;
  };
  savedCardSlug: string | null;
}

const DRAFT_KEY = 'karmey_worker_onboarding_draft';
const WAGE_CHIPS = [500, 700, 900, 1200];

export default function WorkerOnboardingPage() {
  const { locale, t } = useI18n();
  const [draft, setDraft] = useState<DraftState>({
    step: 1,
    consentVoice: true,
    consentContact: true,
    consentNotifications: true,
    fullName: 'Ramesh',
    transcript: '',
    tradeId: null,
    skillIds: [],
    needsReviewSkills: [],
    experienceYears: 5,
    wageMin: 800,
    localityId: null,
    confidenceMap: { trade: 1, experience: 1, wage: 1, locality: 1 },
    savedCardSlug: null,
  });

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingField, setEditingField] = useState<'trade' | 'experience' | 'wage' | 'locality' | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = window.localStorage.getItem(DRAFT_KEY);
        if (raw) {
          setDraft((prev) => ({ ...prev, ...JSON.parse(raw) }));
        }
      } catch {
        // ignore
      }
    });
  }, []);

  const updateDraft = (patch: Partial<DraftState>) => {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleVoiceCaptured = async (payload: {
    audioBase64?: string;
    mimeType?: string;
    durationSeconds: number;
    sampleTranscript?: string;
  }) => {
    setProcessing(true);
    setError(null);
    updateDraft({ step: 3 });

    try {
      const res = await fetch('/api/worker/voice-extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          localeHint: locale,
          audioBase64: payload.audioBase64,
          mimeType: payload.mimeType,
          durationSeconds: payload.durationSeconds,
          sampleTranscript: payload.sampleTranscript,
          consentVoiceProcessing: draft.consentVoice,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Voice extraction failed — choose with buttons below.');
        updateDraft({ step: 4 });
        return;
      }

      const ext = json.extraction as WorkerVoiceExtraction;
      updateDraft({
        transcript: json.transcript,
        tradeId: ext.tradeId.value ?? 'trade_electrician',
        skillIds: ext.skillIds.value,
        needsReviewSkills: ext.needsReviewSkills,
        experienceYears: ext.experienceYears.value ?? 3,
        wageMin: ext.wageMin.value ?? 800,
        localityId: ext.localityId.value, // stays null if unmapped -> triggers locality picker!
        confidenceMap: {
          trade: ext.tradeId.confidence,
          experience: ext.experienceYears.confidence,
          wage: ext.wageMin.confidence,
          locality: ext.localityId.confidence,
        },
        step: 4,
      });
    } catch {
      setError('Network issue — please confirm details manually.');
      updateDraft({ step: 4 });
    } finally {
      setProcessing(false);
    }
  };

  const handleConfirmProfile = async () => {
    if (!draft.tradeId || !draft.localityId) {
      setError('Please pick your trade and Mumbai area.');
      return;
    }
    setProcessing(true);
    setError(null);
    try {
      const res = await fetch('/api/worker/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: draft.fullName.trim() || 'Karmey Worker',
          tradeId: draft.tradeId,
          skillIds:
            draft.skillIds.length > 0
              ? draft.skillIds
              : SKILLS.filter((s) => s.tradeId === draft.tradeId)
                  .slice(0, 2)
                  .map((s) => s.id),
          needsReviewSkills: draft.needsReviewSkills,
          experienceYears: draft.experienceYears,
          wageMin: draft.wageMin,
          wageMax: draft.wageMin + 200,
          localityId: draft.localityId,
          languages: [locale],
          bioTranscript: draft.transcript,
          contactOptIn: draft.consentContact,
          notificationsOptIn: draft.consentNotifications,
        }),
      });
      const json = await res.json();
      if (res.status === 401) {
        setError('Please verify your phone OTP first to save and activate your profile.');
        return;
      }
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not save profile.');
        return;
      }

      try {
        window.localStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore
      }
      updateDraft({ step: 5, savedCardSlug: json.worker.cardSlug });
    } catch {
      setError('Network error saving profile.');
    } finally {
      setProcessing(false);
    }
  };

  const selectedLocality = MUMBAI_LOCALITIES.find((l) => l.id === draft.localityId);
  const localityLabel = selectedLocality
    ? locale === 'hi'
      ? selectedLocality.nameHi
      : locale === 'mr'
        ? selectedLocality.nameMr
        : selectedLocality.nameEn
    : 'Pick Area';

  const tradeLabel =
    draft.tradeId === 'trade_plumber' ? 'Plumber / नल' : 'Electrician / बिजली';

  const spokenSummary = `${tradeLabel}, ${draft.experienceYears} years, ₹${draft.wageMin}, ${localityLabel}`;

  return (
    <div className="h-dvh flex flex-col overflow-hidden bg-[var(--bg-canvas)]">
      <TopHeader />

      <main className="flex-1 overflow-y-auto w-full mx-auto max-w-lg px-4 py-5 pb-12 space-y-5">
        <div className="flex justify-end">
          <SpeakButton compact textToSpeak={spokenSummary} />
        </div>
        <StepProgress currentStep={draft.step} totalSteps={5} />

        {error && (
          <div className="flex items-center gap-2 rounded-2xl bg-red-500/15 p-4 text-base font-bold text-[var(--status-error)]">
            <AlertTriangle className="w-6 h-6 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Step 1: Consent + Name */}
        {draft.step === 1 && (
          <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
            <h1 className="text-2xl font-extrabold">{t.worker.voiceOnboardTitle}</h1>

            <div className="space-y-2">
              <label htmlFor="worker-name" className="block text-lg font-bold">
                Your Name / आपका नाम
              </label>
              <input
                id="worker-name"
                type="text"
                value={draft.fullName}
                onChange={(e) => updateDraft({ fullName: e.target.value })}
                className="w-full min-h-[56px] rounded-2xl border-2 border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 text-lg font-bold"
              />
            </div>

            <div className="space-y-3">
              {[
                { key: 'consentVoice' as const, text: t.worker.consentVoice },
                { key: 'consentContact' as const, text: t.worker.consentContact },
                { key: 'consentNotifications' as const, text: t.worker.consentNotifications },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-start gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-base cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={draft[item.key]}
                    onChange={(e) => updateDraft({ [item.key]: e.target.checked })}
                    className="mt-1 h-6 w-6 accent-[var(--status-success)] shrink-0"
                  />
                  <span>{item.text}</span>
                </label>
              ))}
            </div>

            <Button
              workerSize
              fullWidth
              disabled={!draft.consentVoice}
              onClick={() => updateDraft({ step: 2 })}
            >
              {t.common.next}
            </Button>
          </section>
        )}

        {/* Step 2: Voice Recording OR Manual Trade Picker */}
        {draft.step === 2 && (
          <section className="space-y-4">
            <VoiceRecorder
              isProcessing={processing}
              onRecorded={handleVoiceCaptured}
              onFallbackManual={() =>
                updateDraft({
                  tradeId: draft.tradeId ?? 'trade_electrician',
                  step: 4,
                })
              }
            />

            <div className="grid grid-cols-2 gap-3">
              <BigChoiceCard
                selected={draft.tradeId === 'trade_electrician'}
                onClick={() => updateDraft({ tradeId: 'trade_electrician', step: 4 })}
                icon={<Zap className="w-7 h-7" />}
                title="Electrician"
                subtitle="बिजली / वीज"
              />
              <BigChoiceCard
                selected={draft.tradeId === 'trade_plumber'}
                onClick={() => updateDraft({ tradeId: 'trade_plumber', step: 4 })}
                icon={<Droplets className="w-7 h-7" />}
                title="Plumber"
                subtitle="नल / पाणी"
              />
            </div>

            <Button variant="ghost" workerSize fullWidth onClick={() => updateDraft({ step: 1 })}>
              {t.common.back}
            </Button>
          </section>
        )}

        {/* Step 3: AI Thinking Transcript-to-Fields */}
        {draft.step === 3 && (
          <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center space-y-4">
            <m.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 1.2, repeat: Infinity }}
              className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-amber-500/20 text-[var(--accent-spark)]"
            >
              <Volume2 className="w-10 h-10" />
            </m.div>
            <h2 className="text-xl font-extrabold">{t.common.loading}</h2>
            <div className="h-4 w-3/4 mx-auto rounded-full karmey-skeleton" />
            <div className="h-4 w-1/2 mx-auto rounded-full karmey-skeleton" />
          </section>
        )}

        {/* Step 4: Zero-Literacy Confirmation Icon Cards (Green Tick / Red Cross) */}
        {draft.step === 4 && (
          <section className="space-y-4">
            <h1 className="text-2xl font-extrabold">{t.worker.confirmTitle}</h1>

            {draft.transcript && (
              <div className="rounded-2xl bg-[var(--bg-subtle)] p-4 text-base italic text-[var(--text-secondary)]">
                “{draft.transcript}”
              </div>
            )}

            {draft.needsReviewSkills.length > 0 && (
              <div className="rounded-2xl border border-orange-500/40 bg-orange-500/10 p-4 text-sm font-semibold text-[var(--status-warn)]">
                Other skills noted for review: {draft.needsReviewSkills.join(', ')}
              </div>
            )}

            {/* Card 1: Trade */}
            <div className="rounded-2xl border-2 border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/15 text-[var(--accent-spark)]">
                    {draft.tradeId === 'trade_plumber' ? (
                      <Droplets className="w-7 h-7" />
                    ) : (
                      <Zap className="w-7 h-7" />
                    )}
                  </div>
                  <div className="text-xl font-extrabold">{tradeLabel}</div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    aria-label={t.worker.looksRight}
                    onClick={() => setEditingField(null)}
                    className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--status-success)] text-white cursor-pointer"
                  >
                    <Check className="w-7 h-7" />
                  </button>
                  <button
                    type="button"
                    aria-label={t.worker.needsChange}
                    onClick={() => setEditingField('trade')}
                    className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--status-error)] text-white cursor-pointer"
                  >
                    <X className="w-7 h-7" />
                  </button>
                </div>
              </div>
              {editingField === 'trade' && (
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <BigChoiceCard
                    selected={draft.tradeId === 'trade_electrician'}
                    onClick={() => {
                      updateDraft({ tradeId: 'trade_electrician' });
                      setEditingField(null);
                    }}
                    icon={<Zap className="w-6 h-6" />}
                    title="Electrician"
                  />
                  <BigChoiceCard
                    selected={draft.tradeId === 'trade_plumber'}
                    onClick={() => {
                      updateDraft({ tradeId: 'trade_plumber' });
                      setEditingField(null);
                    }}
                    icon={<Droplets className="w-6 h-6" />}
                    title="Plumber"
                  />
                </div>
              )}
            </div>

            {/* Card 2: Experience (+/- stepper) */}
            <div className="rounded-2xl border-2 border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex items-center justify-between gap-2">
              <div>
                <div className="text-sm text-[var(--text-secondary)]">Experience / अनुभव</div>
                <div className="text-2xl font-extrabold">{draft.experienceYears} yrs</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease years"
                  onClick={() =>
                    updateDraft({ experienceYears: Math.max(0, draft.experienceYears - 1) })
                  }
                  className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <Minus className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  aria-label="Increase years"
                  onClick={() =>
                    updateDraft({ experienceYears: Math.min(45, draft.experienceYears + 1) })
                  }
                  className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-spark)] text-[var(--accent-spark-ink)] cursor-pointer"
                >
                  <Plus className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Card 3: Wage (tap chips) */}
            <div className="rounded-2xl border-2 border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <IndianRupee className="w-6 h-6 text-[var(--accent-spark)]" />
                <span className="text-2xl font-extrabold">₹{draft.wageMin} / day</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {WAGE_CHIPS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => updateDraft({ wageMin: amt })}
                    className={[
                      'min-h-[52px] rounded-xl font-extrabold text-base cursor-pointer',
                      draft.wageMin === amt
                        ? 'bg-[var(--status-success)] text-white'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-primary)]',
                    ].join(' ')}
                  >
                    ₹{amt}
                  </button>
                ))}
              </div>
            </div>

            {/* Card 4: Area (Canonical Mumbai Locality Picker) */}
            <div
              className={[
                'rounded-2xl border-2 bg-[var(--bg-surface)] p-4 space-y-3',
                !draft.localityId || draft.confidenceMap.locality < 0.7
                  ? 'border-[var(--status-warn)]'
                  : 'border-[var(--border-subtle)]',
              ].join(' ')}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="w-6 h-6 text-[var(--accent-spark)]" />
                  <div>
                    <div className="text-sm text-[var(--text-secondary)]">Mumbai Area</div>
                    <div className="text-xl font-extrabold">{localityLabel}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditingField(editingField === 'locality' ? null : 'locality')
                  }
                  className="min-h-[48px] rounded-xl bg-[var(--bg-subtle)] px-4 font-bold cursor-pointer"
                >
                  {t.common.change}
                </button>
              </div>

              {(editingField === 'locality' || !draft.localityId) && (
                <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto pt-1">
                  {MUMBAI_LOCALITIES.map((loc) => (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        updateDraft({ localityId: loc.id });
                        setEditingField(null);
                      }}
                      className={[
                        'min-h-[52px] rounded-xl border px-3 text-left text-sm font-bold cursor-pointer',
                        draft.localityId === loc.id
                          ? 'border-[var(--status-success)] bg-teal-500/15'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]',
                      ].join(' ')}
                    >
                      {locale === 'hi' ? loc.nameHi : locale === 'mr' ? loc.nameMr : loc.nameEn}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="secondary" workerSize onClick={() => updateDraft({ step: 2 })}>
                {t.common.back}
              </Button>
              <Button
                variant="success"
                workerSize
                fullWidth
                disabled={processing || !draft.tradeId || !draft.localityId}
                onClick={handleConfirmProfile}
              >
                {processing ? t.common.loading : t.common.confirm}
              </Button>
            </div>
          </section>
        )}

        {/* Step 5: Celebration + Shareable Karmey Card */}
        {draft.step === 5 && (
          <m.section
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-3xl border-2 border-[var(--status-success)] bg-[var(--bg-surface)] p-6 text-center space-y-5 shadow-lg"
          >
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-teal-500/20 text-[var(--status-success)]">
              <Award className="w-11 h-11" />
            </div>
            <h1 className="text-2xl font-extrabold">{t.worker.profileDone}</h1>

            <div className="flex flex-col gap-3">
              {draft.savedCardSlug && (
                <Link href={`/card/${draft.savedCardSlug}`}>
                  <Button workerSize fullWidth>
                    <QrCode className="w-5 h-5" />
                    <span>{t.worker.shareCard}</span>
                  </Button>
                </Link>
              )}
              <Link href="/worker">
                <Button variant="secondary" workerSize fullWidth>
                  {t.worker.jobsNearYou}
                </Button>
              </Link>
            </div>
          </m.section>
        )}
      </main>

      <WorkerNav />
    </div>
  );
}
