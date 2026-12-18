'use client';

import React from 'react';
import { m } from 'framer-motion';
import { Sparkles } from 'lucide-react';

export function EmptyState({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center space-y-4">
      <m.div
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/15 text-[var(--accent-spark)]"
      >
        <Sparkles className="w-8 h-8" />
      </m.div>
      <div className="space-y-1">
        <h3 className="text-xl font-bold text-[var(--text-primary)]">{title}</h3>
        <p className="text-base text-[var(--text-secondary)] max-w-md">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap justify-center gap-3 pt-1">{actions}</div>}
    </div>
  );
}
