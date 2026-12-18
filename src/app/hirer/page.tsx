'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Bookmark, PlusCircle, Wallet } from 'lucide-react';
import { HirerNav } from '@/components/nav/HirerNav';
import { TopHeader } from '@/components/nav/TopHeader';
import { Button } from '@/components/ui/Button';
import { StatusPill } from '@/components/ui/StatusPill';
import { useI18n } from '@/lib/i18n/context';

interface HirerJobItem {
  id: string;
  title: string;
  tradeId: string;
  status: string;
  preferredDate: string;
  localityName: { en: string; hi: string; mr: string };
  matchCount: number;
  unlockCount: number;
}

export default function HirerHomePage() {
  const { locale, t } = useI18n();
  const [balanceCredits, setBalanceCredits] = useState(0);
  const [jobs, setJobs] = useState<HirerJobItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/hirer/jobs')
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) {
          setBalanceCredits(json.balanceCredits ?? 0);
          setJobs(json.jobs ?? []);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="h-dvh flex flex-col overflow-hidden bg-[var(--bg-canvas)]">
      <TopHeader
        rightSlot={
          <Link
            href="/hirer/credits"
            className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1.5 text-xs font-extrabold text-[var(--accent-spark-hover)]"
          >
            <Wallet className="w-4 h-4" />
            <span>{balanceCredits} credits</span>
          </Link>
        }
      />

      <main className="flex-1 overflow-y-auto w-full mx-auto max-w-3xl px-4 py-6 pb-12 space-y-6">
        {/* Hero Card */}
        <section className="rounded-3xl bg-[var(--bg-navy)] text-white p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
          <div className="space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Mumbai Hirer Workspace
            </div>
            <h1 className="text-2xl font-extrabold">
              Find matched Electricians & Plumbers
            </h1>
            <p className="text-sm text-slate-300">
              Post a job for free, review rule-based explanations, and unlock verified contacts cleanly.
            </p>
          </div>
          <Link href="/hirer/post-job" className="shrink-0 w-full sm:w-auto">
            <Button fullWidth>
              <PlusCircle className="w-5 h-5" />
              <span>{t.hirer.navPostJob}</span>
            </Button>
          </Link>
        </section>

        {/* Active Jobs */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold">{t.hirer.navMyJobs}</h2>
            <Link href="/hirer/jobs" className="text-sm font-bold text-[var(--accent-spark-hover)] underline">
              View all shortlists
            </Link>
          </div>

          {loading ? (
            <div className="h-32 rounded-2xl karmey-skeleton" />
          ) : (
            <div className="grid gap-3">
              {jobs.map((job) => (
                <Link
                  key={job.id}
                  href={`/hirer/jobs?jobId=${job.id}`}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex items-center justify-between gap-4 hover:border-[var(--accent-spark)] transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-extrabold">{job.title}</h3>
                      <StatusPill
                        tone={job.matchCount > 0 ? 'success' : 'warn'}
                        icon={job.matchCount > 0 ? 'check' : 'clock'}
                        label={`${job.matchCount} matches`}
                      />
                    </div>
                    <div className="text-sm text-[var(--text-secondary)]">
                      {job.localityName[locale]} • {job.preferredDate} • {job.unlockCount} unlocked
                    </div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-[var(--accent-spark)] shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Bookmark className="w-4 h-4 text-[var(--accent-spark)]" />
            <span>Prepaid contact unlocks protect worker privacy & save time.</span>
          </div>
          <Link href="/hirer/credits" className="text-sm font-bold underline">
            {t.hirer.buyCredits}
          </Link>
        </section>
      </main>

      <HirerNav />
    </div>
  );
}
