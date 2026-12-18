'use client';

import React from 'react';
import { formatTemplate } from '@/lib/i18n/dictionaries';
import { useI18n } from '@/lib/i18n/context';

export function StepProgress({
  currentStep,
  totalSteps,
  labels,
}: {
  currentStep: number;
  totalSteps: number;
  labels?: string[];
}) {
  const { t } = useI18n();
  return (
    <div className="w-full space-y-2" aria-label={`Step ${currentStep} of ${totalSteps}`}>
      <div className="flex items-center justify-between text-sm font-semibold text-[var(--text-secondary)]">
        <span>{formatTemplate(t.common.stepOf, { step: currentStep, total: totalSteps })}</span>
        {labels?.[currentStep - 1] && (
          <span className="text-[var(--text-primary)]">{labels[currentStep - 1]}</span>
        )}
      </div>
      <div className="flex items-center gap-2">
        {Array.from({ length: totalSteps }).map((_, idx) => {
          const stepNum = idx + 1;
          const active = stepNum === currentStep;
          const done = stepNum < currentStep;
          return (
            <div
              key={stepNum}
              className={[
                'h-2.5 flex-1 rounded-full transition-all',
                done
                  ? 'bg-[var(--status-success)]'
                  : active
                    ? 'bg-[var(--accent-spark)]'
                    : 'bg-[var(--bg-subtle)]',
              ].join(' ')}
            />
          );
        })}
      </div>
    </div>
  );
}
