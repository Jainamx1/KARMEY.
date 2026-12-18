'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Square, Hand } from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';
import { Button } from './Button';

const MAX_RECORD_SECONDS = 45;

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

export function VoiceRecorder({
  onRecorded,
  onFallbackManual,
  isProcessing = false,
}: {
  onRecorded: (payload: {
    audioBase64?: string;
    mimeType?: string;
    durationSeconds: number;
    sampleTranscript?: string;
  }) => void;
  onFallbackManual: () => void;
  isProcessing?: boolean;
}) {
  const { locale, t } = useI18n();
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [micDenied, setMicDenied] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const secondsRef = useRef(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setRecording(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const startRecording = async () => {
    setMicDenied(false);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicDenied(true);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = pickSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      secondsRef.current = 0;
      setSeconds(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = typeof reader.result === 'string' ? reader.result.split(',')[1] : undefined;
          onRecorded({
            audioBase64: base64,
            mimeType: mimeType || 'audio/webm',
            durationSeconds: Math.max(1, secondsRef.current),
          });
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(500);
      setRecording(true);

      timerRef.current = window.setInterval(() => {
        secondsRef.current += 1;
        setSeconds(secondsRef.current);
        if (secondsRef.current >= MAX_RECORD_SECONDS) {
          stopRecording();
        }
      }, 1000);
    } catch {
      setMicDenied(true);
    }
  };

  const ringRadius = 46;
  const circumference = 2 * Math.PI * ringRadius;
  const progress = Math.min(1, seconds / MAX_RECORD_SECONDS);
  const dashOffset = circumference * (1 - progress);

  if (micDenied) {
    return (
      <div className="rounded-2xl border-2 border-[var(--status-warn)] bg-[var(--bg-surface)] p-5 text-center space-y-4">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-orange-500/15 text-[var(--status-warn)]">
          <MicOff className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold">{t.worker.micDeniedTitle}</h3>
        <p className="text-base text-[var(--text-secondary)]">{t.worker.micDeniedBody}</p>
        <div className="flex flex-col gap-2">
          <Button workerSize fullWidth onClick={onFallbackManual}>
            <Hand className="w-5 h-5" />
            <span>{t.worker.useManualEntry}</span>
          </Button>
          <Button variant="secondary" workerSize fullWidth onClick={startRecording}>
            <span>{t.common.retry}</span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center">
      {/* 45s countdown ring + pulsing mic */}
      <div className="relative flex items-center justify-center w-32 h-32">
        <svg className="w-32 h-32 -rotate-90" viewBox="0 0 104 104">
          <circle
            cx="52"
            cy="52"
            r={ringRadius}
            fill="none"
            stroke="var(--bg-subtle)"
            strokeWidth="6"
          />
          <circle
            cx="52"
            cy="52"
            r={ringRadius}
            fill="none"
            stroke={recording ? 'var(--status-error)' : 'var(--accent-spark)'}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-300"
          />
        </svg>
        <button
          type="button"
          disabled={isProcessing}
          onClick={recording ? stopRecording : startRecording}
          aria-label={recording ? t.worker.voiceStopTap : t.worker.voiceStartTap}
          className={[
            'absolute flex h-22 w-22 items-center justify-center rounded-full shadow-lg transition-transform active:scale-95 cursor-pointer',
            recording
              ? 'bg-[var(--status-error)] text-white animate-pulse'
              : 'bg-[var(--accent-spark)] text-[var(--accent-spark-ink)]',
          ].join(' ')}
        >
          {recording ? <Square className="w-8 h-8" /> : <Mic className="w-9 h-9" />}
        </button>
      </div>

      {/* Live waveform bars when recording */}
      <div className="flex items-end justify-center gap-1.5 h-8" aria-hidden="true">
        {[12, 22, 30, 18, 28, 16, 24, 14].map((h, i) => (
          <span
            key={i}
            style={{ height: recording ? `${h}px` : '6px' }}
            className={[
              'w-1.5 rounded-full transition-all duration-200',
              recording ? 'bg-[var(--accent-spark)] animate-bounce' : 'bg-[var(--bg-subtle)]',
            ].join(' ')}
          />
        ))}
      </div>

      <div className="text-lg font-bold">
        {recording
          ? `${seconds}s / ${MAX_RECORD_SECONDS}s — ${t.worker.voiceStopTap}`
          : t.worker.voiceStartTap}
      </div>

      {/* Sample voice simulation button so users/tests without mic hardware can still test voice extraction */}
      <div className="flex flex-wrap justify-center gap-2 pt-1">
        <Button
          variant="secondary"
          disabled={isProcessing}
          onClick={() =>
            onRecorded({
              durationSeconds: 11,
              sampleTranscript:
                locale === 'mr'
                  ? 'मी प्लंबर आहे. मला ६ वर्षांचा अनुभव आहे. मी वांद्रे पश्चिम मध्ये पाईप गळती आणि नळ बसवण्याचे काम करतो. ८०० रुपये.'
                  : locale === 'en'
                    ? 'I am an electrician in Andheri West with 8 years experience in fan installation and wiring, 900 rupees per day.'
                    : 'Main electrician hoon. Mujhe 8 saal ka experience hai. Main Andheri West aur Jogeshwari mein fan aur wiring ka kaam karta hoon. 900 rupaye roz.',
            })
          }
        >
          <span>
            {locale === 'hi'
              ? 'नमूना आवाज़ चलाएं'
              : locale === 'mr'
                ? 'नमुना आवाज वापरा'
                : 'Try Sample Voice Note'}
          </span>
        </Button>
        <Button variant="ghost" onClick={onFallbackManual}>
          <span>{t.worker.useManualEntry}</span>
        </Button>
      </div>
    </div>
  );
}
