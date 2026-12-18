'use client';

import React, { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';

export function SpeakButton({
  textToSpeak,
  compact = false,
}: {
  textToSpeak: string;
  compact?: boolean;
}) {
  const { locale, t } = useI18n();
  const [speaking, setSpeaking] = useState(false);

  const handleSpeak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeaking((prev) => !prev);
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(textToSpeak);
    utter.lang = locale === 'mr' ? 'mr-IN' : locale === 'hi' ? 'hi-IN' : 'en-IN';
    utter.rate = 0.92;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  return (
    <button
      type="button"
      onClick={handleSpeak}
      aria-label={t.common.listenScreen}
      className={[
        'inline-flex items-center justify-center gap-2 rounded-full border-2 border-[var(--accent-spark)] bg-[var(--bg-surface)] text-[var(--text-primary)] font-bold shadow-sm transition-transform active:scale-95 cursor-pointer',
        compact ? 'min-h-[44px] px-3 text-sm' : 'min-h-[56px] px-4 text-base',
      ].join(' ')}
    >
      {speaking ? (
        <VolumeX className="w-5 h-5 text-[var(--status-error)]" />
      ) : (
        <Volume2 className="w-5 h-5 text-[var(--accent-spark)]" />
      )}
      <span>{t.common.listenScreen}</span>
    </button>
  );
}
