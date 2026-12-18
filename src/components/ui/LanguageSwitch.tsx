'use client';

import React from 'react';
import type { Locale } from '@/lib/domain/types';
import { useI18n } from '@/lib/i18n/context';

const LANGS: Array<{ code: Locale; label: string }> = [
  { code: 'hi', label: 'हिन्दी' },
  { code: 'mr', label: 'मराठी' },
  { code: 'en', label: 'EN' },
];

export function LanguageSwitch() {
  const { locale, setLocale } = useI18n();

  return (
    <div
      role="group"
      aria-label="Language switch"
      className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 shadow-xs"
    >
      {LANGS.map((l) => {
        const active = locale === l.code;
        return (
          <button
            key={l.code}
            type="button"
            onClick={() => setLocale(l.code)}
            aria-pressed={active}
            className={[
              'min-h-[36px] px-3 rounded-full text-sm font-semibold transition-colors cursor-pointer',
              active
                ? 'bg-[var(--bg-navy)] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            ].join(' ')}
          >
            {l.label}
          </button>
        );
      })}
    </div>
  );
}
