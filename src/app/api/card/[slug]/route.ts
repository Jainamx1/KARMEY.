import { NextRequest, NextResponse } from 'next/server';
import { getStore } from '@/lib/db/store';
import { SKILLS, TRADES } from '@/lib/domain/seed-data';
import { getLocalityById } from '@/lib/location/geo';

/**
 * Public Shareable Karmey Card payload — intentionally NEVER contains phone numbers.
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const store = getStore();
  const worker = store.workers.find((w) => w.cardSlug === slug && w.status === 'active');
  if (!worker) {
    return NextResponse.json({ ok: false, error: 'Karmey Card not found' }, { status: 404 });
  }

  const trade = TRADES.find((t) => t.id === worker.tradeId);
  const locality = getLocalityById(worker.localityId);
  const skillNames = worker.skillIds
    .map((id) => SKILLS.find((s) => s.id === id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  return NextResponse.json({
    ok: true,
    card: {
      fullName: worker.fullName,
      cardSlug: worker.cardSlug,
      trade: trade
        ? { en: trade.nameEn, hi: trade.nameHi, mr: trade.nameMr }
        : null,
      experienceYears: worker.experienceYears,
      locality: locality
        ? { en: locality.nameEn, hi: locality.nameHi, mr: locality.nameMr }
        : null,
      radiusKm: worker.radiusKm,
      languages: worker.languages,
      skills: skillNames.map((s) => ({
        id: s.id,
        en: s.nameEn,
        hi: s.nameHi,
        mr: s.nameMr,
      })),
      availableToday: worker.availability.availableToday,
      // Explicitly zero phone number on public shareable card
      phoneExposed: false,
    },
  });
}
