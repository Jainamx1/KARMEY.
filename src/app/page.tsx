'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { m } from 'framer-motion';
import { Mic, ShieldCheck, Sparkles, UserCheck, Wrench, Zap } from 'lucide-react';
import { TopHeader } from '@/components/nav/TopHeader';
import { Button } from '@/components/ui/Button';
import { useCapability } from '@/lib/capability/context';
import { useI18n } from '@/lib/i18n/context';

const HeroThreeScene = dynamic(
  () => import('@/components/three/HeroThreeScene'),
  {
    ssr: false,
    loading: () => (
      <div className="h-56 w-full rounded-2xl karmey-skeleton" aria-hidden="true" />
    ),
  }
);

export default function LandingPage() {
  const { mode } = useCapability();
  const { t } = useI18n();

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)]">
      <TopHeader
        rightSlot={
          <Link
            href="/login"
            className="text-sm font-bold text-[var(--text-primary)] underline px-2"
          >
            OTP Login
          </Link>
        }
      />

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-8 space-y-10">
        {/* Hero */}
        <section className="rounded-3xl bg-[var(--bg-navy)] text-white p-6 sm:p-10 shadow-xl grid gap-8 md:grid-cols-2 items-center">
          <div className="space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-500/20 px-3.5 py-1.5 text-xs font-bold text-amber-300">
              <Sparkles className="w-4 h-4" />
              <span>{t.landing.heroBadge}</span>
            </span>

            <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight">
              {t.landing.heroTitle}
            </h1>

            <p className="text-base sm:text-lg text-slate-300">
              {t.landing.heroSubtitle}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Link href="/worker/onboarding" className="flex-1">
                <Button workerSize fullWidth>
                  <Mic className="w-5 h-5" />
                  <span>{t.landing.ctaWorker}</span>
                </Button>
              </Link>
              <Link href="/hirer/post-job" className="flex-1">
                <Button
                  variant="secondary"
                  workerSize
                  fullWidth
                  className="bg-white/10 border-white/25 text-white hover:bg-white/15"
                >
                  <Wrench className="w-5 h-5 text-amber-300" />
                  <span>{t.landing.ctaHirer}</span>
                </Button>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 pt-1">
              <Link href="/login?role=helper" className="underline hover:text-amber-300">
                {t.landing.ctaHelper}
              </Link>
              <span>•</span>
              <Link href="/hirer" className="underline hover:text-amber-300">
                Hirer Dashboard
              </Link>
              <span>•</span>
              <Link href="/worker" className="underline hover:text-amber-300">
                Worker Jobs
              </Link>
            </div>
          </div>

          <m.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45 }}
            className="rounded-2xl bg-slate-900/70 border border-white/10 p-4"
          >
            {mode === 'full' ? (
              <HeroThreeScene />
            ) : (
              <div className="h-56 w-full rounded-2xl flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-slate-800 to-slate-900 text-center p-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400 text-slate-950 shadow-lg">
                  <Zap className="w-9 h-9" />
                </div>
                <div className="text-lg font-bold text-amber-300">Electrician • Plumber</div>
                <div className="text-xs text-slate-300">
                  Andheri • Jogeshwari • Goregaon • Bandra • Powai
                </div>
              </div>
            )}
          </m.div>
        </section>

        {/* How it works */}
        <section className="space-y-4">
          <h2 className="text-2xl font-extrabold text-[var(--text-primary)]">
            {t.landing.howItWorksTitle}
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-2">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/15 text-[var(--accent-spark)]">
                <Mic className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold">{t.landing.workerStepTitle}</h3>
              <p className="text-base text-[var(--text-secondary)]">
                {t.landing.workerStepDesc}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-2">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-500/15 text-[var(--status-success)]">
                <UserCheck className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold">{t.landing.hirerStepTitle}</h3>
              <p className="text-base text-[var(--text-secondary)]">
                {t.landing.hirerStepDesc}
              </p>
            </div>
          </div>
        </section>

        {/* Trust strip */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex items-start gap-3">
          <ShieldCheck className="w-6 h-6 text-[var(--status-success)] shrink-0 mt-0.5" />
          <p className="text-sm sm:text-base font-medium text-[var(--text-secondary)]">
            {t.landing.trustNote}
          </p>
        </section>
      </main>
    </div>
  );
}
