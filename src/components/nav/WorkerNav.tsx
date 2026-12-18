'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Briefcase, HelpCircle, Mic, UserCheck } from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';

export function WorkerNav() {
  const pathname = usePathname();
  const { t } = useI18n();

  const items = [
    { href: '/worker', label: t.worker.navJobs, icon: Briefcase },
    { href: '/worker/profile', label: t.worker.navProfile, icon: UserCheck },
    { href: '/worker/help', label: t.worker.navHelp, icon: HelpCircle },
  ];

  return (
    <>
      {/* Floating voice mic CTA (hidden when already on voice onboarding) */}
      {pathname !== '/worker/onboarding' && (
        <Link
          href="/worker/onboarding"
          aria-label="Voice onboarding"
          className="fixed bottom-20 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent-spark)] text-[var(--accent-spark-ink)] shadow-xl border-2 border-white"
        >
          <Mic className="w-7 h-7" />
        </Link>
      )}

      {/* Exact 3-item Worker Bottom Bar (flex-shrink-0 inside h-dvh shell so it never overlaps content) */}
      <nav
        aria-label="Worker navigation"
        className="shrink-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]"
      >
        <div className="mx-auto grid max-w-lg grid-cols-3">
          {items.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={[
                  'flex min-h-[64px] flex-col items-center justify-center gap-1 text-xs font-bold',
                  active ? 'text-[var(--accent-spark-hover)]' : 'text-[var(--text-secondary)]',
                ].join(' ')}
              >
                <Icon className="w-6 h-6" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
