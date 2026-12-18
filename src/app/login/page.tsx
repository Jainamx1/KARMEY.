'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Phone, PhoneCall, ShieldCheck } from 'lucide-react';
import { TopHeader } from '@/components/nav/TopHeader';
import { Button } from '@/components/ui/Button';
import { SpeakButton } from '@/components/ui/SpeakButton';
import type { UserRole } from '@/lib/domain/types';
import { formatTemplate } from '@/lib/i18n/dictionaries';
import { useI18n } from '@/lib/i18n/context';

function LoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { locale, t } = useI18n();

  const initialRole = (params.get('role') as UserRole) || 'worker';
  const nextPath = params.get('next');

  const [role, setRole] = useState<UserRole>(initialRole);
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [code, setCode] = useState('');
  const [resendSec, setResendSec] = useState(0);
  const [previewOtp, setPreviewOtp] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (resendSec <= 0) return;
    const id = window.setTimeout(() => setResendSec((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [resendSec]);

  // WebOTP Android SMS auto-read hook (safe no-op if unsupported)
  useEffect(() => {
    if (!otpSent || typeof navigator === 'undefined' || !('credentials' in navigator)) return;
    const ac = new AbortController();
    (navigator.credentials as unknown as { get: (opts: unknown) => Promise<{ code?: string }> })
      .get({ otp: { transport: ['sms'] }, signal: ac.signal })
      .then((cred) => {
        if (cred?.code) setCode(cred.code);
      })
      .catch(() => {});
    return () => ac.abort();
  }, [otpSent]);

  const sendOtp = async (channel: 'sms' | 'voice') => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, channel }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not send OTP.');
        return;
      }
      setOtpSent(true);
      setResendSec(json.resendAfterSeconds ?? 30);
      setPreviewOtp(json.devOtpPreview ?? null);
    } catch {
      setError('Network error sending OTP.');
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          code,
          role,
          preferredLang: locale,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Invalid OTP.');
        return;
      }

      if (nextPath) {
        router.push(nextPath);
      } else if (role === 'worker') {
        router.push('/worker/onboarding');
      } else if (role === 'helper') {
        router.push('/worker/help');
      } else if (role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/hirer');
      }
    } catch {
      setError('Network error verifying OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-md px-4 py-8 space-y-6">
      <div className="flex justify-end">
        <SpeakButton compact textToSpeak={`${t.auth.title}. ${t.auth.phoneLabel}`} />
      </div>

      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm space-y-5">
        <h1 className="text-2xl font-extrabold">{t.auth.title}</h1>

        {/* Role picker */}
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ['worker', t.auth.roleWorker],
              ['hirer', t.auth.roleHirer],
              ['helper', t.auth.roleHelper],
              ['admin', t.auth.roleAdmin],
            ] as Array<[UserRole, string]>
          ).map(([r, label]) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={[
                'min-h-[48px] rounded-xl border-2 px-3 text-sm font-bold cursor-pointer',
                role === r
                  ? 'border-[var(--accent-spark)] bg-amber-500/15'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]',
              ].join(' ')}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Quick demo number fill for pilot testers */}
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              setRole('worker');
              setPhone('9820011101');
            }}
            className="rounded-full bg-[var(--bg-subtle)] px-3 py-1.5 font-semibold cursor-pointer"
          >
            Demo Worker (Ramesh)
          </button>
          <button
            type="button"
            onClick={() => {
              setRole('hirer');
              setPhone('9820022201');
            }}
            className="rounded-full bg-[var(--bg-subtle)] px-3 py-1.5 font-semibold cursor-pointer"
          >
            Demo Hirer (Anita)
          </button>
          <button
            type="button"
            onClick={() => {
              setRole('admin');
              setPhone('9999900000');
            }}
            className="rounded-full bg-[var(--bg-subtle)] px-3 py-1.5 font-semibold cursor-pointer"
          >
            Demo Admin
          </button>
        </div>

        {error && (
          <div className="rounded-xl bg-red-500/10 p-3 text-sm font-semibold text-[var(--status-error)]">
            {error}
          </div>
        )}

        <div className="space-y-2">
          <label htmlFor="phone-input" className="block text-base font-bold">
            {t.auth.phoneLabel}
          </label>
          <div className="flex items-center gap-2 rounded-2xl border-2 border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 min-h-[56px]">
            <span className="text-lg font-bold text-[var(--text-secondary)]">+91</span>
            <input
              id="phone-input"
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t.auth.phonePlaceholder}
              className="w-full bg-transparent text-xl font-bold outline-none"
            />
          </div>
        </div>

        {!otpSent ? (
          <div className="space-y-2">
            <Button
              workerSize
              fullWidth
              disabled={loading || phone.trim().length < 10}
              onClick={() => sendOtp('sms')}
            >
              <Phone className="w-5 h-5" />
              <span>{t.auth.sendOtpSms}</span>
            </Button>
            <Button
              variant="secondary"
              workerSize
              fullWidth
              disabled={loading || phone.trim().length < 10}
              onClick={() => sendOtp('voice')}
            >
              <PhoneCall className="w-5 h-5" />
              <span>{t.auth.sendOtpVoice}</span>
            </Button>
          </div>
        ) : (
          <form onSubmit={verifyOtp} className="space-y-4">
            {previewOtp && (
              <div className="rounded-xl bg-teal-500/15 p-3 text-sm font-semibold text-[var(--status-success)]">
                Mock OTP (local/pilot mode): <span className="font-mono text-base">{previewOtp}</span>
              </div>
            )}
            <div className="space-y-2">
              <label htmlFor="otp-input" className="block text-base font-bold">
                {t.auth.otpLabel}
              </label>
              <input
                id="otp-input"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="w-full min-h-[56px] rounded-2xl border-2 border-[var(--accent-spark)] bg-[var(--bg-canvas)] px-4 text-center text-2xl font-extrabold tracking-[0.4em] outline-none"
              />
            </div>

            <Button type="submit" workerSize fullWidth disabled={loading || code.length !== 6}>
              <ShieldCheck className="w-5 h-5" />
              <span>{t.auth.verifyOtp}</span>
            </Button>

            <div className="flex items-center justify-between text-sm">
              <button
                type="button"
                disabled={resendSec > 0}
                onClick={() => sendOtp('sms')}
                className="font-semibold underline disabled:opacity-50 cursor-pointer"
              >
                {resendSec > 0
                  ? formatTemplate(t.auth.resendIn, { sec: resendSec })
                  : t.auth.sendOtpSms}
              </button>
              <button
                type="button"
                disabled={resendSec > 0}
                onClick={() => sendOtp('voice')}
                className="font-semibold underline disabled:opacity-50 cursor-pointer"
              >
                {t.auth.sendOtpVoice}
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)]">
      <TopHeader />
      <Suspense fallback={<div className="p-8 text-center">Loading...</div>}>
        <LoginInner />
      </Suspense>
    </div>
  );
}
