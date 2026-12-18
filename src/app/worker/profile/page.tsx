'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, QrCode, Shield, Trash2 } from 'lucide-react';
import { TopHeader } from '@/components/nav/TopHeader';
import { WorkerNav } from '@/components/nav/WorkerNav';
import { Button } from '@/components/ui/Button';
import { SpeakButton } from '@/components/ui/SpeakButton';
import { StatusPill } from '@/components/ui/StatusPill';
import { Toast } from '@/components/ui/Toast';
import { useCapability } from '@/lib/capability/context';
import { MUMBAI_LOCALITIES } from '@/lib/domain/seed-data';
import type { WorkerProfile } from '@/lib/domain/types';
import { useI18n } from '@/lib/i18n/context';

export default function WorkerProfilePage() {
  const { locale, t } = useI18n();
  const { manualLiteOverride, setManualLiteOverride } = useCapability();
  const [worker, setWorker] = useState<WorkerProfile | null>(null);
  const [maskedPhone, setMaskedPhone] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/worker/profile')
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) {
          setWorker(json.worker);
          setMaskedPhone(json.maskedPhone || '');
        }
      })
      .catch(() => {});
  }, []);

  const toggleConsent = async (
    consentType: 'hirer_contact' | 'notifications',
    granted: boolean
  ) => {
    const res = await fetch('/api/privacy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ consentType, granted }),
    });
    if (res.ok && worker) {
      setWorker({
        ...worker,
        contactOptIn: consentType === 'hirer_contact' ? granted : worker.contactOptIn,
        notificationsOptIn:
          consentType === 'notifications' ? granted : worker.notificationsOptIn,
      });
      setToast('Consent updated.');
      window.setTimeout(() => setToast(null), 2000);
    }
  };

  const handleExport = async () => {
    const res = await fetch('/api/privacy');
    if (res.ok) {
      setToast('Data export JSON fetched (DPDP compliant).');
      window.setTimeout(() => setToast(null), 2500);
    }
  };

  const loc = MUMBAI_LOCALITIES.find((l) => l.id === worker?.localityId);
  const locName = loc
    ? locale === 'hi'
      ? loc.nameHi
      : locale === 'mr'
        ? loc.nameMr
        : loc.nameEn
    : 'Mumbai';

  return (
    <div className="h-dvh flex flex-col overflow-hidden bg-[var(--bg-canvas)]">
      <TopHeader />

      <main className="flex-1 overflow-y-auto w-full mx-auto max-w-lg px-4 py-5 pb-24 space-y-5">
        <div className="flex justify-end">
          <SpeakButton
            compact
            textToSpeak={`${worker?.fullName || 'Profile'}, ${locName}`}
          />
        </div>
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h1 className="text-2xl font-extrabold">
                {worker?.fullName || t.worker.navProfile}
              </h1>
              <p className="text-base text-[var(--text-secondary)]">
                {maskedPhone || 'Not signed in'} • {locName}
              </p>
            </div>
            <StatusPill
              tone={worker?.status === 'active' ? 'success' : 'warn'}
              icon={worker?.status === 'active' ? 'check' : 'warn'}
              label={worker?.status || 'guest'}
            />
          </div>

          {!worker && (
            <Link href="/login?role=worker">
              <Button workerSize fullWidth>
                Sign in with Mobile OTP
              </Button>
            </Link>
          )}

          {worker && (
            <>
              <div className="grid grid-cols-2 gap-3 text-base">
                <div className="rounded-2xl bg-[var(--bg-subtle)] p-4">
                  <div className="text-xs text-[var(--text-secondary)]">Experience</div>
                  <div className="text-xl font-extrabold">{worker.experienceYears ?? 0} yrs</div>
                </div>
                <div className="rounded-2xl bg-[var(--bg-subtle)] p-4">
                  <div className="text-xs text-[var(--text-secondary)]">Daily Rate</div>
                  <div className="text-xl font-extrabold">₹{worker.wageMin ?? 800}/day</div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Link href={`/card/${worker.cardSlug}`}>
                  <Button workerSize fullWidth>
                    <QrCode className="w-5 h-5" />
                    <span>{t.worker.shareCard}</span>
                  </Button>
                </Link>
                <Link href="/worker/onboarding">
                  <Button variant="secondary" workerSize fullWidth>
                    <span>{t.common.change}</span>
                  </Button>
                </Link>
              </div>
            </>
          )}
        </section>

        {/* Consents & Lite Mode */}
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <Shield className="w-5 h-5 text-[var(--status-success)]" />
            <span>Privacy, Consents & Settings</span>
          </h2>

          <label className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--bg-canvas)] p-4 cursor-pointer">
            <span className="text-base font-semibold">{t.common.liteMode} (Low Data / Battery)</span>
            <input
              type="checkbox"
              checked={manualLiteOverride}
              onChange={(e) => setManualLiteOverride(e.target.checked)}
              className="h-6 w-6 accent-[var(--accent-spark)]"
            />
          </label>

          {worker && (
            <>
              <label className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--bg-canvas)] p-4 cursor-pointer">
                <span className="text-base">{t.worker.consentContact}</span>
                <input
                  type="checkbox"
                  checked={worker.contactOptIn}
                  onChange={(e) => toggleConsent('hirer_contact', e.target.checked)}
                  className="h-6 w-6 accent-[var(--status-success)] shrink-0"
                />
              </label>

              <label className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--bg-canvas)] p-4 cursor-pointer">
                <span className="text-base">{t.worker.consentNotifications}</span>
                <input
                  type="checkbox"
                  checked={worker.notificationsOptIn}
                  onChange={(e) => toggleConsent('notifications', e.target.checked)}
                  className="h-6 w-6 accent-[var(--status-success)] shrink-0"
                />
              </label>

              <div className="flex gap-2 pt-2">
                <Button variant="secondary" fullWidth onClick={handleExport}>
                  <Download className="w-4 h-4" />
                  <span>Export Data</span>
                </Button>
                <Button
                  variant="danger"
                  onClick={async () => {
                    const r = await fetch('/api/privacy', { method: 'DELETE' });
                    if (r.ok) {
                      setWorker(null);
                      setToast('Account deleted.');
                    }
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </Button>
              </div>
            </>
          )}
        </section>
      </main>

      <Toast message={toast} />
      <WorkerNav />
    </div>
  );
}
