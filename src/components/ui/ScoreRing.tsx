'use client';

import React from 'react';
import { m } from 'framer-motion';

export function ScoreRing({ score }: { score: number }) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center w-14 h-14 shrink-0"
      title={`Rule-based match indicator: ${clamped}/100 (fit guide, not a quality guarantee)`}
    >
      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 48 48">
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          stroke="var(--bg-subtle)"
          strokeWidth="5"
        />
        <m.circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          stroke="var(--status-success)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
        />
      </svg>
      <span className="absolute text-sm font-extrabold text-[var(--text-primary)]">
        {clamped}
      </span>
    </div>
  );
}
