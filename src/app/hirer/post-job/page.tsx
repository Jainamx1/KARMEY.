'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Droplets, Sparkles, Zap } from 'lucide-react';
import { HirerNav } from '@/components/nav/HirerNav';
import { TopHeader } from '@/components/nav/TopHeader';
import { BigChoiceCard } from '@/components/ui/BigChoiceCard';
import { Button } from '@/components/ui/Button';
import { StepProgress } from '@/components/ui/StepProgress';
import { MUMBAI_LOCALITIES, SKILLS } from '@/lib/domain/seed-data';
import type { TimeWindow, TradeId } from '@/lib/domain/types';
import { useI18n } from '@/lib/i18n/context';

export default function PostJobPage() {
  const router = useRouter();
  const { locale, t } = useI18n();

  const [today, setToday] = useState('2026-12-18');
  const [tomorrow, setTomorrow] = useState('2026-12-19');

  const [step, setStep] = useState(1);
  const [quickVoiceText, setQuickVoiceText] = useState('');
  const [clarifying, setClarifying] = useState<string[]>([]);
  const [tradeId, setTradeId] = useState<TradeId>('trade_electrician');
  const [skillIds, setSkillIds] = useState<string[]>(['skill_elec_fan']);
  const [localityId, setLocalityId] = useState('loc_andheri_west');
  const [preferredDate, setPreferredDate] = useState('2026-12-19');

  React.useEffect(() => {
    queueMicrotask(() => {
      const now = Date.now();
      const td = new Date(now).toISOString().slice(0, 10);
      const tm = new Date(now + 86_400_000).toISOString().slice(0, 10);
      setToday(td);
      setTomorrow(tm);
      setPreferredDate(tm);
    });
  }, []);
  const [preferredWindow, setPreferredWindow] = useState<TimeWindow>('morning');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [budgetMin, setBudgetMin] = useState(700);
  const [budgetMax, setBudgetMax] = useState(1000);
  const [materialsNote, setMaterialsNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const parseQuickRequest = async () => {
    if (!quickVoiceText.trim()) return;
    const res = await fetch('/api/hirer/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'parse_only', rawVoiceText: quickVoiceText }),
    });
    const json = await res.json();
    if (json.ok && json.parsed) {
      if (json.parsed.tradeId) setTradeId(json.parsed.tradeId);
      if (json.parsed.skillIds?.length) setSkillIds(json.parsed.skillIds);
      if (json.parsed.localityId) setLocalityId(json.parsed.localityId);
      if (json.parsed.preferredDate) setPreferredDate(json.parsed.preferredDate);
      if (json.parsed.preferredWindow) setPreferredWindow(json.parsed.preferredWindow);
      if (json.parsed.budgetMin) setBudgetMin(json.parsed.budgetMin);
      setDescription(quickVoiceText);
      setClarifying(json.parsed.clarifyingQuestions || []);
    }
  };

  const toggleSkill = (id: string) => {
    setSkillIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/hirer/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'create',
          tradeId,
          skillIds,
          title:
            title.trim() ||
            (tradeId === 'trade_electrician'
              ? 'Electrician Service Request'
              : 'Plumber Service Request'),
          description: description.trim() || quickVoiceText.trim() || 'Standard work request',
          localityId,
          preferredDate,
          preferredWindow,
          budgetMin,
          budgetMax,
          materialsNote,
        }),
      });
      const json = await res.json();
      if (res.status === 401) {
        router.push('/login?role=hirer&next=/hirer/post-job');
        return;
      }
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not post job.');
        return;
      }
      router.push(`/hirer/jobs?jobId=${json.job.id}`);
    } catch {
      setError('Network error posting job.');
    } finally {
      setSubmitting(false);
    }
  };

  const tradeSkills = SKILLS.filter((s) => s.tradeId === tradeId);

  return (
    <div className="h-dvh flex flex-col overflow-hidden bg-[var(--bg-canvas)]">
      <TopHeader />

      <main className="flex-1 overflow-y-auto w-full mx-auto max-w-xl px-4 py-6 pb-12 space-y-5">
        <StepProgress currentStep={step} totalSteps={4} />

        {error && (
          <div className="rounded-xl bg-red-500/15 p-3 text-sm font-bold text-[var(--status-error)]">
            {error}
          </div>
        )}

        {/* Step 1: Trade + Quick Smart Parse */}
        {step === 1 && (
          <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
            <h1 className="text-2xl font-extrabold">{t.hirer.postJobTitle}</h1>

            <div className="space-y-2">
              <label htmlFor="quick-job-text" className="text-sm font-bold text-[var(--text-secondary)]">
                Describe briefly (optional smart pre-fill)
              </label>
              <div className="flex gap-2">
                <input
                  id="quick-job-text"
                  type="text"
                  value={quickVoiceText}
                  onChange={(e) => setQuickVoiceText(e.target.value)}
                  placeholder="Need an electrician tomorrow morning for fan installation in Andheri"
                  className="flex-1 min-h-[48px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
                />
                <Button variant="secondary" onClick={parseQuickRequest}>
                  <Sparkles className="w-4 h-4" />
                  <span>Parse</span>
                </Button>
              </div>
              {clarifying.length > 0 && (
                <div className="rounded-xl bg-amber-500/10 p-3 text-xs font-semibold text-[var(--accent-spark-hover)] space-y-1">
                  {clarifying.map((q) => (
                    <div key={q}>• {q}</div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <BigChoiceCard
                selected={tradeId === 'trade_electrician'}
                onClick={() => {
                  setTradeId('trade_electrician');
                  setSkillIds(['skill_elec_fan']);
                }}
                icon={<Zap className="w-7 h-7" />}
                title="Electrician"
              />
              <BigChoiceCard
                selected={tradeId === 'trade_plumber'}
                onClick={() => {
                  setTradeId('trade_plumber');
                  setSkillIds(['skill_plumb_leak']);
                }}
                icon={<Droplets className="w-7 h-7" />}
                title="Plumber"
              />
            </div>

            <Button fullWidth onClick={() => setStep(2)}>
              {t.common.next}
            </Button>
          </section>
        )}

        {/* Step 2: Skills & Description */}
        {step === 2 && (
          <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
            <h2 className="text-xl font-extrabold">What work is needed?</h2>

            <div className="flex flex-wrap gap-2">
              {tradeSkills.map((sk) => {
                const selected = skillIds.includes(sk.id);
                return (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() => toggleSkill(sk.id)}
                    className={[
                      'min-h-[44px] rounded-full border px-4 text-sm font-bold cursor-pointer',
                      selected
                        ? 'border-[var(--status-success)] bg-teal-500/15 text-[var(--status-success)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]',
                    ].join(' ')}
                  >
                    {locale === 'hi' ? sk.nameHi : locale === 'mr' ? sk.nameMr : sk.nameEn}
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              placeholder="Job title (e.g. 2 Ceiling Fan Installation)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full min-h-[48px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3"
            />

            <textarea
              rows={3}
              placeholder="Work details, materials or tools note..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
            />

            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setStep(1)}>
                {t.common.back}
              </Button>
              <Button fullWidth onClick={() => setStep(3)}>
                {t.common.next}
              </Button>
            </div>
          </section>
        )}

        {/* Step 3: Mumbai Locality & Date/Time */}
        {step === 3 && (
          <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
            <h2 className="text-xl font-extrabold">Where & When?</h2>

            <div className="space-y-2">
              <label htmlFor="job-locality" className="text-sm font-bold">
                Mumbai Locality
              </label>
              <select
                id="job-locality"
                value={localityId}
                onChange={(e) => setLocalityId(e.target.value)}
                className="w-full min-h-[48px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-semibold"
              >
                {MUMBAI_LOCALITIES.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPreferredDate(today)}
                className={[
                  'min-h-[48px] rounded-xl border-2 font-bold cursor-pointer',
                  preferredDate === today
                    ? 'border-[var(--accent-spark)] bg-amber-500/15'
                    : 'border-[var(--border-subtle)]',
                ].join(' ')}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setPreferredDate(tomorrow)}
                className={[
                  'min-h-[48px] rounded-xl border-2 font-bold cursor-pointer',
                  preferredDate === tomorrow
                    ? 'border-[var(--accent-spark)] bg-amber-500/15'
                    : 'border-[var(--border-subtle)]',
                ].join(' ')}
              >
                Tomorrow
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {(['morning', 'afternoon', 'evening', 'flexible'] as TimeWindow[]).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setPreferredWindow(w)}
                  className={[
                    'min-h-[44px] rounded-xl border text-xs font-bold capitalize cursor-pointer',
                    preferredWindow === w
                      ? 'border-[var(--status-success)] bg-teal-500/15'
                      : 'border-[var(--border-subtle)]',
                  ].join(' ')}
                >
                  {w}
                </button>
              ))}
            </div>

            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setStep(2)}>
                {t.common.back}
              </Button>
              <Button fullWidth onClick={() => setStep(4)}>
                {t.common.next}
              </Button>
            </div>
          </section>
        )}

        {/* Step 4: Budget & Post */}
        {step === 4 && (
          <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
            <h2 className="text-xl font-extrabold">Expected Budget & Materials</h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-[var(--text-secondary)]">Min ₹/day</label>
                <input
                  type="number"
                  value={budgetMin}
                  onChange={(e) => setBudgetMin(Number(e.target.value))}
                  className="w-full min-h-[48px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[var(--text-secondary)]">Max ₹/day</label>
                <input
                  type="number"
                  value={budgetMax}
                  onChange={(e) => setBudgetMax(Number(e.target.value))}
                  className="w-full min-h-[48px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-bold"
                />
              </div>
            </div>

            <input
              type="text"
              placeholder="Materials/tools on site (optional)"
              value={materialsNote}
              onChange={(e) => setMaterialsNote(e.target.value)}
              className="w-full min-h-[48px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3"
            />

            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setStep(3)}>
                {t.common.back}
              </Button>
              <Button variant="success" fullWidth disabled={submitting} onClick={handleSubmit}>
                {submitting ? t.common.loading : 'Find Matched Workers'}
              </Button>
            </div>
          </section>
        )}
      </main>

      <HirerNav />
    </div>
  );
}
