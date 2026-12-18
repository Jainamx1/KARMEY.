'use client';

import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, Lock } from 'lucide-react';

type Tone = 'success' | 'warn' | 'error' | 'neutral';

const TONE_MAP: Record<Tone, string> = {
  success: 'bg-teal-500/15 text-[var(--status-success)] border-teal-500/30',
  warn: 'bg-orange-500/15 text-[var(--status-warn)] border-orange-500/30',
  error: 'bg-red-500/15 text-[var(--status-error)] border-red-500/30',
  neutral: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
};

export function StatusPill({
  tone = 'neutral',
  icon = 'clock',
  label,
}: {
  tone?: Tone;
  icon?: 'check' | 'warn' | 'clock' | 'lock';
  label: string;
}) {
  const Icon =
    icon === 'check'
      ? CheckCircle2
      : icon === 'warn'
        ? AlertTriangle
        : icon === 'lock'
          ? Lock
          : Clock;

  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold',
        TONE_MAP[tone],
      ].join(' ')}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}
