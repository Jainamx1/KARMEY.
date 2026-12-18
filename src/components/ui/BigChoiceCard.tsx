'use client';

import React from 'react';
import { Check } from 'lucide-react';

export function BigChoiceCard({
  selected,
  onClick,
  icon,
  title,
  subtitle,
}: {
  selected: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={[
        'relative flex flex-col items-start gap-2 rounded-2xl border-2 p-4 text-left transition-all min-h-[112px] w-full cursor-pointer active:scale-[0.98]',
        selected
          ? 'border-[var(--accent-spark)] bg-amber-500/10 shadow-md'
          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-spark)]',
      ].join(' ')}
    >
      <div className="flex w-full items-center justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--accent-spark)]">
          {icon}
        </div>
        {selected && (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--status-success)] text-white">
            <Check className="w-4 h-4" />
          </span>
        )}
      </div>
      <div className="text-lg font-bold text-[var(--text-primary)]">{title}</div>
      {subtitle && <div className="text-sm text-[var(--text-secondary)]">{subtitle}</div>}
    </button>
  );
}
