'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, MapPin, ToggleLeft, ToggleRight, Zap } from 'lucide-react';
import { TopHeader } from '@/components/nav/TopHeader';
import { WorkerNav } from '@/components/nav/WorkerNav';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { SpeakButton } from '@/components/ui/SpeakButton';
import { Toast } from '@/components/ui/Toast';
import type { WorkerProfile } from '@/lib/domain/types';
import { useI18n } from '@/lib/i18n/context';

interface WorkerJobCard {
  id: string;
  tradeId: string;
  title: string;
  description: string;
  localityName: { en: string; hi: string; mr: string };
  approxDistance: { en: string; hi: string; mr: string };
  preferredDate: string;
  preferredWindow: string;
  budgetMin: number | null;
  budgetMax: number | null;
  expressedInterest: boolean;
}

export default function WorkerHomePage() {
  const { locale, t } = useI18n();
  const [worker, setWorker] = useState<WorkerProfile | null>(null);
  const [jobs, setJobs] = useState<WorkerJobCard[]>([]);
  const [contactRequestsCount, setContactRequestsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const res = await fetch('/api/worker/jobs');
      const json = await res.json();
      if (json.ok) {
        setWorker(json.worker);
        setJobs(json.jobs || []);
        setContactRequestsCount(json.contactRequestsCount || 0);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleAvailability = async () => {
    if (!worker) return;
    const next = !worker.availability.availableToday;
    setWorker({
      ...worker,
      availability: { ...worker.availability, availableToday: next },
    });
    const res = await fetch('/api/worker/availability', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ availableToday: next }),
    });
    if (res.status === 401) {
      setToast('Please sign in with OTP to save availability.');
    } else if (res.ok) {
      setToast(next ? t.worker.availableYes : t.worker.availableNo);
    }
    window.setTimeout(() => setToast(null), 2500);
  };

  const expressInterest = async (jobId: string) => {
    const res = await fetch('/api/worker/interest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId, status: 'interested' }),
    });
    if (res.status === 401) {
      setToast('Please sign in with mobile OTP first.');
      window.setTimeout(() => setToast(null), 2500);
      return;
    }
    if (res.ok) {
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, expressedInterest: true } : j))
      );
      setToast(t.worker.interestedSent);
      window.setTimeout(() => setToast(null), 2500);
    }
  };

  const available = Boolean(worker?.availability.availableToday);

  return (
    <div className="h-dvh flex flex-col overflow-hidden bg-[var(--bg-canvas)]">
      <TopHeader />

      <main className="flex-1 overflow-y-auto w-full mx-auto max-w-lg px-4 py-5 pb-24 space-y-5">
        <div className="flex justify-end">
          <SpeakButton
            compact
            textToSpeak={`${t.worker.availableToday} ${available ? t.worker.availableYes : t.worker.availableNo}. ${t.worker.jobsNearYou}: ${jobs.length}`}
          />
        </div>
        {/* 1-tap Available Today Card */}
        <section className="rounded-3xl bg-[var(--bg-navy)] text-white p-5 space-y-4 shadow-md">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-sm text-slate-300">{worker?.fullName || 'KARMEY Worker'}</div>
              <h1 className="text-xl font-extrabold">{t.worker.availableToday}</h1>
            </div>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-amber-300">
              {contactRequestsCount} unlocks
            </span>
          </div>

          <button
            type="button"
            onClick={toggleAvailability}
            aria-pressed={available}
            className={[
              'flex min-h-[60px] w-full items-center justify-between rounded-2xl px-5 text-lg font-extrabold transition-colors cursor-pointer',
              available
                ? 'bg-[var(--status-success)] text-white'
                : 'bg-slate-800 text-slate-200 border border-slate-600',
            ].join(' ')}
          >
            <span>{available ? t.worker.availableYes : t.worker.availableNo}</span>
            {available ? (
              <ToggleRight className="w-9 h-9 shrink-0" />
            ) : (
              <ToggleLeft className="w-9 h-9 shrink-0" />
            )}
          </button>

          <div className="flex gap-2">
            <Link href="/worker/onboarding" className="flex-1">
              <Button variant="primary" workerSize fullWidth>
                <Zap className="w-5 h-5" />
                <span>{t.worker.voiceOnboardTitle}</span>
              </Button>
            </Link>
          </div>
        </section>

        {/* Nearby matching jobs */}
        <section className="space-y-3">
          <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
            {t.worker.jobsNearYou}
          </h2>

          {loading ? (
            <div className="h-36 rounded-2xl karmey-skeleton" />
          ) : jobs.length === 0 ? (
            <EmptyState
              title={t.worker.noJobsYet}
              description={t.worker.availableToday}
            />
          ) : (
            jobs.map((job) => (
              <article
                key={job.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-lg font-extrabold text-[var(--text-primary)]">
                    {job.title}
                  </h3>
                  {job.budgetMin && (
                    <span className="rounded-xl bg-amber-500/15 px-3 py-1 text-base font-extrabold text-[var(--accent-spark-hover)] shrink-0">
                      ₹{job.budgetMin}
                      {job.budgetMax && job.budgetMax !== job.budgetMin ? `–${job.budgetMax}` : ''}
                    </span>
                  )}
                </div>

                <p className="text-base text-[var(--text-secondary)]">{job.description}</p>

                <div className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">
                  <MapPin className="w-5 h-5 text-[var(--accent-spark)]" />
                  <span>
                    {job.localityName[locale]} ({job.approxDistance[locale]})
                  </span>
                </div>

                <div className="text-sm text-[var(--text-secondary)]">
                  {job.preferredDate} • {job.preferredWindow}
                </div>

                {job.expressedInterest ? (
                  <div className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-teal-500/15 text-lg font-bold text-[var(--status-success)]">
                    <CheckCircle2 className="w-6 h-6" />
                    <span>{t.worker.interestedSent}</span>
                  </div>
                ) : (
                  <Button
                    workerSize
                    fullWidth
                    onClick={() => expressInterest(job.id)}
                  >
                    <span>{t.worker.expressInterest}</span>
                  </Button>
                )}
              </article>
            ))
          )}
        </section>
      </main>

      <Toast message={toast} />
      <WorkerNav />
    </div>
  );
}
