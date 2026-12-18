'use client';

import React from 'react';
import { Bookmark, MapPin, RotateCcw, Sparkles } from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';
import type { WorkerMatchResult } from '@/lib/matching/engine';
import { LockedField } from './LockedField';
import { ScoreRing } from './ScoreRing';
import { StatusPill } from './StatusPill';

export interface ShortlistItem extends WorkerMatchResult {
  isUnlocked: boolean;
  unlockId: string | null;
  problemReported: boolean;
  maskedPhone: string;
  revealedContact: {
    phone: string;
    telHref: string;
    whatsappHref: string | null;
  } | null;
}

export function MatchCard({
  item,
  isSaved,
  onToggleSave,
  onUnlock,
  onReportProblem,
  onRepeatHire,
}: {
  item: ShortlistItem;
  isSaved: boolean;
  onToggleSave: (workerId: string) => void;
  onUnlock: (item: ShortlistItem) => void;
  onReportProblem?: (unlockId: string) => void;
  onRepeatHire?: (item: ShortlistItem) => void;
}) {
  const { locale, t } = useI18n();

  const availTone =
    item.availabilityStatus === 'confirmed_available'
      ? 'success'
      : item.availabilityStatus === 'unconfirmed_stale'
        ? 'warn'
        : 'neutral';

  const availLabel =
    item.availabilityStatus === 'confirmed_available'
      ? 'Confirmed available'
      : item.availabilityStatus === 'unconfirmed_stale'
        ? 'Availability unconfirmed'
        : 'Partial schedule match';

  return (
    <article className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-xs space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-extrabold text-[var(--text-primary)]">
              {item.fullName}
            </h3>
            {item.expressedInterest && (
              <StatusPill tone="success" icon="check" label="Interested" />
            )}
          </div>
          <div className="text-sm font-semibold text-[var(--text-secondary)]">
            {item.tradeName[locale]} • {item.experienceYears ?? '?'} yrs exp
            {item.wageMin ? ` • ₹${item.wageMin}${item.wageMax && item.wageMax !== item.wageMin ? `–${item.wageMax}` : ''}/day` : ''}
          </div>
          <div className="flex items-center gap-1.5 text-sm text-[var(--text-secondary)]">
            <MapPin className="w-4 h-4 text-[var(--accent-spark)] shrink-0" />
            <span>
              {item.localityName[locale]} ({item.approxDistance[locale]})
            </span>
          </div>
        </div>
        <ScoreRing score={item.score} />
      </div>

      <div className="flex flex-wrap gap-2">
        <StatusPill
          tone={availTone}
          icon={availTone === 'success' ? 'check' : 'warn'}
          label={availLabel}
        />
        {item.skillNamesEn.slice(0, 3).map((s) => (
          <span
            key={s}
            className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]"
          >
            {s}
          </span>
        ))}
      </div>

      <div className="rounded-xl bg-[var(--bg-subtle)] p-3 text-sm text-[var(--text-primary)] flex gap-2">
        <Sparkles className="w-4 h-4 text-[var(--accent-spark)] shrink-0 mt-0.5" />
        <p>{item.explanation[locale]}</p>
      </div>

      <LockedField
        maskedPhone={item.maskedPhone}
        isUnlocked={item.isUnlocked}
        phone={item.revealedContact?.phone}
        whatsappHref={item.revealedContact?.whatsappHref}
        onUnlockClick={() => onUnlock(item)}
        unlockLabel={t.hirer.unlockContact}
        lockedLabel={t.hirer.lockedContact}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onToggleSave(item.workerId)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 text-xs font-semibold cursor-pointer"
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-amber-500 text-amber-500' : ''}`} />
            <span>{isSaved ? t.hirer.savedWorker : t.hirer.saveWorker}</span>
          </button>
          {onRepeatHire && (
            <button
              type="button"
              onClick={() => onRepeatHire(item)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t.hirer.repeatHire}</span>
            </button>
          )}
        </div>

        {item.isUnlocked && item.unlockId && onReportProblem && !item.problemReported && (
          <button
            type="button"
            onClick={() => onReportProblem(item.unlockId!)}
            className="text-xs font-semibold text-[var(--status-warn)] underline cursor-pointer"
          >
            {t.hirer.problemButton}
          </button>
        )}
        {item.problemReported && (
          <span className="text-xs font-semibold text-[var(--text-secondary)]">
            Issue logged
          </span>
        )}
      </div>
    </article>
  );
}
