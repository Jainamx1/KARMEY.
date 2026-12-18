'use client';

import React, { Suspense, use, useEffect, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { Award, CheckCircle2, MapPin, ShieldCheck, Wrench } from 'lucide-react';
import { TopHeader } from '@/components/nav/TopHeader';
import { useI18n } from '@/lib/i18n/context';

interface CardData {
  fullName: string;
  cardSlug: string;
  trade: { en: string; hi: string; mr: string } | null;
  experienceYears: number | null;
  locality: { en: string; hi: string; mr: string } | null;
  radiusKm: number;
  skills: Array<{ id: string; en: string; hi: string; mr: string }>;
  availableToday: boolean;
  phoneExposed: false;
}

function CardInner({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { locale } = useI18n();
  const [card, setCard] = useState<CardData | null>(null);
  const [qrUrl, setQrUrl] = useState<string>('');
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    fetch(`/api/card/${encodeURIComponent(slug)}`)
      .then((r) => {
        if (!r.ok) {
          setNotFound(true);
          return null;
        }
        return r.json();
      })
      .then(async (json) => {
        if (json?.ok && json.card) {
          setCard(json.card);
          const url = typeof window !== 'undefined' ? window.location.href : `https://karmey.in/card/${slug}`;
          const dataUrl = await QRCode.toDataURL(url, { width: 180, margin: 1 });
          setQrUrl(dataUrl);
        }
      })
      .catch(() => setNotFound(true));
  }, [slug]);

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      {notFound ? (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center space-y-3">
          <h1 className="text-xl font-extrabold">Karmey Card not found</h1>
          <Link href="/" className="underline text-sm font-bold">
            Go to KARMEY Home
          </Link>
        </div>
      ) : !card ? (
        <div className="h-96 rounded-3xl karmey-skeleton" />
      ) : (
        <article className="rounded-3xl bg-[var(--bg-navy)] text-white p-6 shadow-2xl space-y-5 border border-amber-400/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-extrabold uppercase tracking-wider">
              <Award className="w-4 h-4" />
              <span>KARMEY WORKER CARD</span>
            </div>
            {card.availableToday && (
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-bold text-teal-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Available Today</span>
              </span>
            )}
          </div>

          <div>
            <h1 className="text-2xl font-extrabold">{card.fullName}</h1>
            <div className="text-base font-semibold text-amber-300 mt-1 flex items-center gap-2">
              <Wrench className="w-4 h-4" />
              <span>
                {card.trade?.[locale]} • {card.experienceYears ?? 0} yrs experience
              </span>
            </div>
            <div className="text-sm text-slate-300 mt-1 flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              <span>
                {card.locality?.[locale]} ({card.radiusKm} km service area)
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {card.skills.map((s) => (
              <span
                key={s.id}
                className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-200"
              >
                {s[locale]}
              </span>
            ))}
          </div>

          {qrUrl && (
            <div className="flex items-center gap-4 rounded-2xl bg-white p-4 text-slate-900">
              <img src={qrUrl} alt="Karmey Card QR" className="w-24 h-24 rounded-lg" />
              <div className="text-xs space-y-1">
                <div className="font-extrabold text-sm">Scan to verify & hire on KARMEY</div>
                <p className="text-slate-600">
                  Phone number is protected. Unlock contact safely via KARMEY.
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-4 h-4 text-teal-400" />
              Self-confirmed profile (no phone shown)
            </span>
            <Link href="/hirer/post-job" className="text-amber-300 font-bold underline">
              Hire via KARMEY
            </Link>
          </div>
        </article>
      )}
    </main>
  );
}

export default function KarmeyCardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)]">
      <TopHeader />
      <Suspense fallback={<div className="p-8 text-center">Loading Karmey Card...</div>}>
        <CardInner params={params} />
      </Suspense>
    </div>
  );
}
