'use client';

import React from 'react';
import { Lock, Phone, MessageCircle } from 'lucide-react';

export function LockedField({
  maskedPhone,
  isUnlocked,
  phone,
  whatsappHref,
  onUnlockClick,
  unlockLabel,
  lockedLabel,
}: {
  maskedPhone: string;
  isUnlocked: boolean;
  phone?: string | null;
  whatsappHref?: string | null;
  onUnlockClick: () => void;
  unlockLabel: string;
  lockedLabel: string;
}) {
  if (isUnlocked && phone) {
    return (
      <div className="flex flex-wrap items-center gap-2 pt-2">
        <a
          href={`tel:${phone}`}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--status-success)] px-4 font-bold text-white"
        >
          <Phone className="w-4 h-4" />
          <span>{phone}</span>
        </a>
        {whatsappHref && (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-[var(--status-success)] px-4 font-bold text-[var(--status-success)]"
          >
            <MessageCircle className="w-4 h-4" />
            <span>WhatsApp</span>
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
      <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
        <Lock className="w-4 h-4 text-[var(--accent-spark)] shrink-0" />
        <div>
          <div className="font-mono font-semibold text-[var(--text-primary)]">{maskedPhone}</div>
          <div className="text-xs">{lockedLabel}</div>
        </div>
      </div>
      <button
        type="button"
        onClick={onUnlockClick}
        className="min-h-[44px] rounded-xl bg-[var(--accent-spark)] px-4 text-sm font-bold text-[var(--accent-spark-ink)] cursor-pointer hover:bg-[var(--accent-spark-hover)]"
      >
        {unlockLabel}
      </button>
    </div>
  );
}
