'use client';

import React from 'react';

type Variant = 'primary' | 'secondary' | 'success' | 'danger' | 'ghost';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  workerSize?: boolean;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    'bg-[var(--accent-spark)] hover:bg-[var(--accent-spark-hover)] text-[var(--accent-spark-ink)] font-bold shadow-sm',
  secondary:
    'bg-[var(--bg-surface)] border-2 border-[var(--border-subtle)] hover:border-[var(--accent-spark)] text-[var(--text-primary)] font-semibold',
  success:
    'bg-[var(--status-success)] hover:opacity-95 text-white font-bold shadow-sm',
  danger:
    'bg-[var(--status-error)] hover:opacity-95 text-white font-bold shadow-sm',
  ghost:
    'bg-transparent hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] font-medium',
};

export function Button({
  variant = 'primary',
  workerSize = false,
  fullWidth = false,
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      className={[
        'inline-flex items-center justify-center gap-2 rounded-2xl px-5 transition-transform active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer',
        workerSize ? 'min-h-[56px] text-lg py-3.5' : 'min-h-[48px] text-base py-2.5',
        fullWidth ? 'w-full' : '',
        VARIANT_CLASSES[variant],
        className,
      ].join(' ')}
    >
      {children}
    </button>
  );
}
