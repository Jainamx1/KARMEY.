import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { evaluateAvailability, isAvailabilityFresh } from '@/lib/domain/availability';
import { MUMBAI_LOCALITIES } from '@/lib/domain/seed-data';
import { getStore, resetStoreForTests, withLock } from '@/lib/db/store';
import {
  formatApproxDistance,
  getLocalityById,
  haversineKm,
  isWithinRadiusKm,
  resolveLocalityFromText,
} from '@/lib/location/geo';

describe('Phase 2 — Mumbai Location Model & Availability', () => {
  it('resolves English, Hindi, Marathi, aliases, and common misspellings to canonical locality IDs', () => {
    assert.equal(resolveLocalityFromText('Andheri West').localityId, 'loc_andheri_west');
    assert.equal(resolveLocalityFromText('Main अंधेरी में काम करता हूँ').localityId, 'loc_andheri_west');
    assert.equal(resolveLocalityFromText('Mi वांद्रे madhe electrician aahe').localityId, 'loc_bandra_west');
    assert.equal(resolveLocalityFromText('Sakinaka near Marol').localityId, 'loc_andheri_east');
    assert.equal(resolveLocalityFromText('jogeshwarii').localityId, 'loc_jogeshwari_west');
    assert.equal(resolveLocalityFromText('boriwali').localityId, 'loc_borivali_west');
  });

  it('returns null localityId for unmapped places so UI opens the locality picker', () => {
    const res = resolveLocalityFromText('Unknown Mars Colony XYZ');
    assert.equal(res.localityId, null);
    assert.deepEqual(res.allMatchedIds, []);
  });

  it('computes realistic Haversine distance and respects radius boundary cases', () => {
    const andheriW = getLocalityById('loc_andheri_west')!;
    const jogeshwariW = getLocalityById('loc_jogeshwari_west')!;
    const powai = getLocalityById('loc_powai')!;

    assert.equal(haversineKm(andheriW, andheriW), 0);
    const ajDist = haversineKm(andheriW, jogeshwariW);
    assert.ok(ajDist > 1 && ajDist < 3, `Expected ~1.7 km, got ${ajDist}`);

    const apDist = haversineKm(andheriW, powai);
    assert.ok(apDist > 7 && apDist < 10, `Expected ~8.3 km, got ${apDist}`);

    assert.equal(isWithinRadiusKm('loc_andheri_west', 'loc_jogeshwari_west', ajDist).within, true);
    assert.equal(isWithinRadiusKm('loc_andheri_west', 'loc_jogeshwari_west', ajDist - 0.05).within, false);
    assert.equal(formatApproxDistance(2.6, 'en'), '~3 km away');
  });

  it('seeds at least 20 canonical Mumbai localities with multilingual names', () => {
    assert.ok(MUMBAI_LOCALITIES.length >= 20);
    for (const loc of MUMBAI_LOCALITIES) {
      assert.ok(loc.nameEn && loc.nameHi && loc.nameMr);
      assert.ok(Number.isFinite(loc.lat) && Number.isFinite(loc.lng));
    }
  });

  it('marks stale availability older than configurable threshold as unconfirmed', () => {
    const now = new Date('2026-12-18T10:00:00Z');
    const freshDate = '2026-12-16T10:00:00Z'; // 2 days ago
    const staleDate = '2026-12-05T10:00:00Z'; // 13 days ago

    assert.equal(isAvailabilityFresh(freshDate, now, 7), true);
    assert.equal(isAvailabilityFresh(staleDate, now, 7), false);

    const evalFresh = evaluateAvailability(
      {
        daysOfWeek: ['sat', 'sun', 'fri'],
        timeWindows: ['morning'],
        availableToday: true,
        updatedAt: freshDate,
      },
      '2026-12-19', // Saturday
      'morning',
      now,
      7
    );
    assert.equal(evalFresh.isFresh, true);
    assert.equal(evalFresh.statusLabel, 'confirmed_available');

    const evalStale = evaluateAvailability(
      {
        daysOfWeek: ['sat'],
        timeWindows: ['morning'],
        availableToday: false,
        updatedAt: staleDate,
      },
      '2026-12-19',
      'morning',
      now,
      7
    );
    assert.equal(evalStale.isFresh, false);
    assert.equal(evalStale.statusLabel, 'unconfirmed_stale');
  });

  it('serializes concurrent mutations with withLock and seeds demo store cleanly', async () => {
    const store = resetStoreForTests();
    assert.equal(store.workers.length, 5);
    assert.equal(getStore().wallets.get('hir_anita'), 3);

    const order: number[] = [];
    await Promise.all([
      withLock('test_key', async () => {
        await new Promise((r) => setTimeout(r, 15));
        order.push(1);
      }),
      withLock('test_key', async () => {
        order.push(2);
      }),
    ]);
    assert.deepEqual(order, [1, 2]);
  });
});
