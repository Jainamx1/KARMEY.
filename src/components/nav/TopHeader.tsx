'use client';

import React from 'react';
import Link from 'next/link';
import { Zap } from 'lucide-react';
import { useCapability } from '@/lib/capability/context';
import { useI18n } from '@/lib/i18n/context';
import { LanguageSwitch } from '@/components/ui/LanguageSwitch';

export function TopHeader({ rightSlot }: { rightSlot?: React.ReactNode }) {
  const { mode, manualLiteOverride, setManualLiteOverride } = useCapability();
  const { t } = useI18n();

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-extrabold tracking-tight text-xl">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-navy)] text-[var(--accent-spark)]">
            <Zap className="w-5 h-5" />
          </span>
          <span>KARMEY</span>
        </Link>

        <div className="flex items-center gap-2">
          {rightSlot}
          <button
            type="button"
            onClick={() => setManualLiteOverride(!manualLiteOverride)}
            title="Toggle Lite Mode for low-data / battery saving"
            className="hidden sm:inline-flex min-h-[36px] items-center rounded-full border border-[var(--border-subtle)] px-3 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
          >
            {manualLiteOverride || mode !== 'full' ? t.common.liteMode : t.common.fullMode}
          </button>
          <LanguageSwitch />
        </div>
      </div>
    </header>
  );
}
