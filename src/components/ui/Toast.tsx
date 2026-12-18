'use client';

import React from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';

export function Toast({
  message,
  tone = 'success',
}: {
  message: string | null;
  tone?: 'success' | 'error';
}) {
  if (!message) return null;
  const Icon = tone === 'success' ? CheckCircle2 : AlertCircle;
  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        'fixed bottom-24 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold text-white shadow-lg max-w-[92vw]',
        tone === 'success' ? 'bg-[var(--status-success)]' : 'bg-[var(--status-error)]',
      ].join(' ')}
    >
      <Icon className="w-5 h-5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
