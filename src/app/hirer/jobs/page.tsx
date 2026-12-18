'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Columns, Frown, Meh, Smile } from 'lucide-react';
import { HirerNav } from '@/components/nav/HirerNav';
import { TopHeader } from '@/components/nav/TopHeader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { MatchCard, type ShortlistItem } from '@/components/ui/MatchCard';
import { Toast } from '@/components/ui/Toast';
import { UnlockSheet, type UnlockableWorker } from '@/components/ui/UnlockSheet';
import { useI18n } from '@/lib/i18n/context';

interface ColdStart {
  hasMatchesAtBaseRadius: boolean;
  workersWithinPlus5Km: number;
  workersWithinPlus10Km: number;
  recommendedRadiusKm: number | null;
}

function HirerJobsInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { locale, t } = useI18n();

  const selectedJobId = params.get('jobId') || '';
  const [jobs, setJobs] = useState<Array<{ id: string; title: string; status: string }>>([]);
  const [activeJobId, setActiveJobId] = useState(selectedJobId);
  const [matches, setMatches] = useState<ShortlistItem[]>([]);
  const [coldStart, setColdStart] = useState<ColdStart | null>(null);
  const [balanceCredits, setBalanceCredits] = useState(0);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [compareMode, setCompareMode] = useState(false);
  const [radiusOverride, setRadiusOverride] = useState<number | null>(null);
  const [unlockTarget, setUnlockTarget] = useState<UnlockableWorker | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadShortlist = useCallback(async (jobId: string, rad?: number | null) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (jobId) qs.set('jobId', jobId);
      if (rad) qs.set('radiusKm', String(rad));
      const res = await fetch(`/api/hirer/shortlist?${qs.toString()}`);
      const json = await res.json();
      if (json.ok) {
        setActiveJobId(json.job.id);
        setMatches(json.matches || []);
        setColdStart(json.coldStart || null);
        setBalanceCredits(json.balanceCredits ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch('/api/hirer/jobs')
      .then((r) => r.json())
      .then((json) => {
        if (json.ok && json.jobs?.length) {
          setJobs(json.jobs);
          const id = selectedJobId || json.jobs[0].id;
          loadShortlist(id, radiusOverride);
        } else {
          setLoading(false);
        }
      });
  }, [selectedJobId, loadShortlist, radiusOverride]);

  const handleToggleSave = async (workerId: string) => {
    const currentlySaved = savedIds.includes(workerId);
    const res = await fetch('/api/hirer/saved', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workerId, saved: !currentlySaved }),
    });
    if (res.status === 401) {
      router.push('/login?role=hirer&next=/hirer/jobs');
      return;
    }
    if (res.ok) {
      setSavedIds((prev) =>
        currentlySaved ? prev.filter((id) => id !== workerId) : [...prev, workerId]
      );
    }
  };

  const handleReportProblem = async (unlockId: string) => {
    const res = await fetch('/api/hirer/unlock/problem', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ unlockId, reason: 'wrong_number' }),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      setToast(
        json.resolution === 'auto_reversed'
          ? 'Credit automatically refunded to your wallet.'
          : 'Reported to Karmey support queue.'
      );
      if (json.balanceCredits !== undefined) setBalanceCredits(json.balanceCredits);
      loadShortlist(activeJobId, radiusOverride);
      window.setTimeout(() => setToast(null), 3000);
    }
  };

  const submitOutcome = async (
    outcome: 'hired' | 'not_hired',
    ratingEmoji: 'happy' | 'neutral' | 'unhappy'
  ) => {
    const res = await fetch('/api/hirer/engagement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId: activeJobId, outcome, ratingEmoji }),
    });
    if (res.status === 401) {
      router.push('/login?role=hirer&next=/hirer/jobs');
      return;
    }
    if (res.ok) {
      setToast('Outcome saved! Thank you for closing the loop.');
      window.setTimeout(() => setToast(null), 2500);
    }
  };

  return (
    <main className="flex-1 overflow-y-auto w-full mx-auto max-w-4xl px-4 py-6 pb-12 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold">{t.hirer.shortlistTitle}</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Scores indicate rule-based fit (skills, availability, distance, experience, wage) — not a guarantee of quality.
          </p>
        </div>
        <Button variant="secondary" onClick={() => setCompareMode((c) => !c)}>
          <Columns className="w-4 h-4" />
          <span>{t.hirer.compareToggle}</span>
        </Button>
      </div>

      {/* Job Switcher */}
      {jobs.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {jobs.map((j) => (
            <button
              key={j.id}
              type="button"
              onClick={() => {
                setRadiusOverride(null);
                loadShortlist(j.id, null);
              }}
              className={[
                'min-h-[40px] rounded-full px-4 text-sm font-bold whitespace-nowrap cursor-pointer border',
                activeJobId === j.id
                  ? 'bg-[var(--bg-navy)] text-white border-[var(--bg-navy)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]',
              ].join(' ')}
            >
              {j.title}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          <div className="h-48 rounded-2xl karmey-skeleton" />
          <div className="h-48 rounded-2xl karmey-skeleton" />
        </div>
      ) : matches.length === 0 ? (
        <EmptyState
          title={t.hirer.noMatchesTitle}
          description="Try widening your search radius in Mumbai or get notified when matching workers join."
          actions={
            <>
              {coldStart?.recommendedRadiusKm && (
                <Button
                  onClick={() => {
                    setRadiusOverride(coldStart.recommendedRadiusKm);
                    loadShortlist(activeJobId, coldStart.recommendedRadiusKm);
                  }}
                >
                  {t.hirer.widenRadius} ({coldStart.recommendedRadiusKm} km)
                </Button>
              )}
              <Button
                variant="secondary"
                onClick={() => {
                  setToast('We will notify you when matching workers join!');
                  window.setTimeout(() => setToast(null), 2500);
                }}
              >
                {t.hirer.notifyWhenJoin}
              </Button>
            </>
          }
        />
      ) : compareMode ? (
        <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--bg-subtle)]">
              <tr>
                <th className="p-3">Factor</th>
                {matches.slice(0, 3).map((m) => (
                  <th key={m.workerId} className="p-3 font-extrabold">
                    {m.fullName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              <tr>
                <td className="p-3 font-semibold">Fit Score</td>
                {matches.slice(0, 3).map((m) => (
                  <td key={m.workerId} className="p-3 font-extrabold text-[var(--status-success)]">
                    {m.score}/100
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3 font-semibold">Experience</td>
                {matches.slice(0, 3).map((m) => (
                  <td key={m.workerId} className="p-3">{m.experienceYears ?? '?'} yrs</td>
                ))}
              </tr>
              <tr>
                <td className="p-3 font-semibold">Area</td>
                {matches.slice(0, 3).map((m) => (
                  <td key={m.workerId} className="p-3">{m.localityName[locale]} ({m.approxDistance[locale]})</td>
                ))}
              </tr>
              <tr>
                <td className="p-3 font-semibold">Expected Rate</td>
                {matches.slice(0, 3).map((m) => (
                  <td key={m.workerId} className="p-3">₹{m.wageMin ?? '—'}/day</td>
                ))}
              </tr>
              <tr>
                <td className="p-3 font-semibold">Availability</td>
                {matches.slice(0, 3).map((m) => (
                  <td key={m.workerId} className="p-3">{m.availabilityStatus}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-4">
          {matches.map((item) => (
            <MatchCard
              key={item.workerId}
              item={item}
              isSaved={savedIds.includes(item.workerId)}
              onToggleSave={handleToggleSave}
              onReportProblem={handleReportProblem}
              onRepeatHire={() => router.push('/hirer/post-job')}
              onUnlock={(target) => {
                setUnlockTarget({
                  workerId: target.workerId,
                  fullName: target.fullName,
                  localityLabel: target.localityName[locale],
                  maskedPhone: target.maskedPhone,
                  isUnlocked: target.isUnlocked,
                  unlockId: target.unlockId,
                  revealedContact: target.revealedContact,
                });
              }}
            />
          ))}
        </div>
      )}

      {/* Post-job 1-tap feedback */}
      {activeJobId && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-bold">{t.hirer.didYouHire}</div>
          <div className="flex gap-2">
            <Button variant="success" onClick={() => submitOutcome('hired', 'happy')}>
              <Smile className="w-4 h-4" />
              <span>Hired</span>
            </Button>
            <Button variant="secondary" onClick={() => submitOutcome('not_hired', 'neutral')}>
              <Meh className="w-4 h-4" />
              <span>Still deciding</span>
            </Button>
            <Button variant="ghost" onClick={() => submitOutcome('not_hired', 'unhappy')}>
              <Frown className="w-4 h-4" />
              <span>Not hired</span>
            </Button>
          </div>
        </section>
      )}

      <UnlockSheet
        open={Boolean(unlockTarget)}
        jobId={activeJobId}
        worker={unlockTarget}
        balanceCredits={balanceCredits}
        onClose={() => setUnlockTarget(null)}
        onUnlocked={(res) => {
          setBalanceCredits(res.balanceCredits);
          setMatches((prev) =>
            prev.map((m) =>
              m.workerId === res.workerId
                ? {
                    ...m,
                    isUnlocked: true,
                    unlockId: res.unlockId,
                    revealedContact: res.revealedContact,
                  }
                : m
            )
          );
          setToast('Contact unlocked!');
          window.setTimeout(() => setToast(null), 2500);
        }}
      />

      <Toast message={toast} />
    </main>
  );
}

export default function HirerJobsPage() {
  return (
    <div className="h-dvh flex flex-col overflow-hidden bg-[var(--bg-canvas)]">
      <TopHeader />
      <Suspense fallback={<div className="flex-1 p-8 text-center">Loading shortlist...</div>}>
        <HirerJobsInner />
      </Suspense>
      <HirerNav />
    </div>
  );
}
