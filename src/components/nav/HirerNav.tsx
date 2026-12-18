'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Briefcase, Home, PlusCircle, Wallet } from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';

export function HirerNav() {
  const pathname = usePathname();
  const { t } = useI18n();

  return (
    <nav
      aria-label="Hirer navigation"
      className="fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]"
    >
      {/* Exact 4-item Hirer Bottom Bar with center Post a Job */}
      <div className="mx-auto grid max-w-xl grid-cols-4 items-center">
        <Link
          href="/hirer"
          className={[
            'flex min-h-[64px] flex-col items-center justify-center gap-1 text-xs font-bold',
            pathname === '/hirer' ? 'text-[var(--accent-spark-hover)]' : 'text-[var(--text-secondary)]',
          ].join(' ')}
        >
          <Home className="w-5 h-5" />
          <span>{t.hirer.navHome}</span>
        </Link>

        <Link
          href="/hirer/post-job"
          className="flex min-h-[64px] flex-col items-center justify-center gap-1 text-xs font-extrabold text-[var(--accent-spark-ink)]"
        >
          <span className="flex h-11 w-11 -mt-4 items-center justify-center rounded-full bg-[var(--accent-spark)] shadow-md">
            <PlusCircle className="w-6 h-6" />
          </span>
          <span className="text-[var(--text-primary)]">{t.hirer.navPostJob}</span>
        </Link>

        <Link
          href="/hirer/jobs"
          className={[
            'flex min-h-[64px] flex-col items-center justify-center gap-1 text-xs font-bold',
            pathname === '/hirer/jobs' ? 'text-[var(--accent-spark-hover)]' : 'text-[var(--text-secondary)]',
          ].join(' ')}
        >
          <Briefcase className="w-5 h-5" />
          <span>{t.hirer.navMyJobs}</span>
        </Link>

        <Link
          href="/hirer/credits"
          className={[
            'flex min-h-[64px] flex-col items-center justify-center gap-1 text-xs font-bold',
            pathname === '/hirer/credits' ? 'text-[var(--accent-spark-hover)]' : 'text-[var(--text-secondary)]',
          ].join(' ')}
        >
          <Wallet className="w-5 h-5" />
          <span>{t.hirer.navCredits}</span>
        </Link>
      </div>
    </nav>
  );
}
