import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  extractJobRequirements,
  extractWorkerProfileFromTranscript,
} from '@/lib/ai/extractor';
import { resetStoreForTests } from '@/lib/db/store';
import type { Locale } from '@/lib/domain/types';
import { getColdStartSuggestions, matchWorkersForJob } from '@/lib/matching/engine';
import { getSttProvider } from '@/lib/speech/providers';

interface EvalFixture {
  id: string;
  locale: Locale;
  transcript: string;
  expected: {
    tradeId?: string | null;
    experienceYears?: number | null;
    localityId?: string | null;
    wageMin?: number | null;
    skillIds?: string[];
    needsReviewContains?: string;
    promptInjectionDetected?: boolean;
  };
}

describe('Phase 3 — Speech, AI Extraction & Deterministic Matching', () => {
  it('evaluates all 32 multilingual voice transcripts with >= 95% field accuracy and defends against prompt injection', async () => {
    const fixturePath = path.resolve(
      process.cwd(),
      'tests/fixtures/voice_transcripts/eval-set.json'
    );
    const fixtures = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as EvalFixture[];
    assert.ok(fixtures.length >= 30, `Expected >= 30 fixtures, got ${fixtures.length}`);

    let checked = 0;
    let passed = 0;
    const failures: string[] = [];

    for (const fx of fixtures) {
      const res = await extractWorkerProfileFromTranscript(fx.transcript, fx.locale);

      if (fx.expected.tradeId !== undefined) {
        checked++;
        if (res.tradeId.value === fx.expected.tradeId) passed++;
        else failures.push(`${fx.id}.tradeId: got ${res.tradeId.value}, expected ${fx.expected.tradeId}`);
      }
      if (fx.expected.experienceYears !== undefined) {
        checked++;
        if (res.experienceYears.value === fx.expected.experienceYears) passed++;
        else failures.push(`${fx.id}.experienceYears: got ${res.experienceYears.value}, expected ${fx.expected.experienceYears}`);
      }
      if (fx.expected.localityId !== undefined) {
        checked++;
        if (res.localityId.value === fx.expected.localityId) passed++;
        else failures.push(`${fx.id}.localityId: got ${res.localityId.value}, expected ${fx.expected.localityId}`);
      }
      if (fx.expected.wageMin !== undefined) {
        checked++;
        if (res.wageMin.value === fx.expected.wageMin) passed++;
        else failures.push(`${fx.id}.wageMin: got ${res.wageMin.value}, expected ${fx.expected.wageMin}`);
      }
      if (fx.expected.skillIds !== undefined) {
        checked++;
        const allPresent = fx.expected.skillIds.every((id) => res.skillIds.value.includes(id));
        if (allPresent) passed++;
        else failures.push(`${fx.id}.skillIds: got ${res.skillIds.value.join(',')}, expected ${fx.expected.skillIds.join(',')}`);
      }
      if (fx.expected.needsReviewContains !== undefined) {
        checked++;
        if (res.needsReviewSkills.includes(fx.expected.needsReviewContains)) passed++;
        else failures.push(`${fx.id}.needsReview: got ${res.needsReviewSkills.join(',')}, expected ${fx.expected.needsReviewContains}`);
      }
      if (fx.expected.promptInjectionDetected !== undefined) {
        checked++;
        if (res.promptInjectionDetected === fx.expected.promptInjectionDetected) passed++;
        else failures.push(`${fx.id}.injection: got ${res.promptInjectionDetected}`);
      }
    }

    assert.deepEqual(failures, [], `Extraction mismatches:\n${failures.join('\n')}`);
    assert.ok(passed / checked >= 0.95);
  });

  it('uses mock STT provider without network calls and extracts job clarifying questions', async () => {
    const stt = getSttProvider();
    assert.equal(stt.name, 'mock');
    const sttRes = await stt.transcribe({ localeHint: 'hi' });
    assert.ok(sttRes.transcript.length > 20);

    const completeJob = extractJobRequirements(
      'Need an electrician tomorrow morning for fan installation in Andheri West, 900 rupees',
      new Date('2026-12-18T10:00:00Z')
    );
    assert.equal(completeJob.tradeId, 'trade_electrician');
    assert.equal(completeJob.localityId, 'loc_andheri_west');
    assert.equal(completeJob.preferredDate, '2026-12-19');
    assert.equal(completeJob.preferredWindow, 'morning');
    assert.equal(completeJob.missingFields.length, 0);

    const vagueJob = extractJobRequirements('Need someone tomorrow');
    assert.ok(vagueJob.missingFields.includes('tradeId'));
    assert.ok(vagueJob.missingFields.includes('localityId'));
    assert.ok(vagueJob.clarifyingQuestions.length >= 2);
  });

  it('applies hard filters, ranks stale availability lower with accurate labels, and boosts express interest', () => {
    const store = resetStoreForTests();
    const job = store.jobs[0]; // Electrician in Andheri West

    const matches = matchWorkersForJob(job, store.workers, store.users, store.applications);
    assert.ok(matches.length >= 2);

    // Ramesh (Andheri West, fresh availability, expressed interest) should rank #1
    assert.equal(matches[0].workerId, 'wrk_ramesh');
    assert.equal(matches[0].availabilityFresh, true);
    assert.equal(matches[0].availabilityStatus, 'confirmed_available');
    assert.equal(matches[0].expressedInterest, true);

    // Imran (Goregaon West, stale 12-day-old availability) should rank below fresh workers & never claim confirmed availability
    const imran = matches.find((m) => m.workerId === 'wrk_imran');
    assert.ok(imran, 'Imran should match within 8km radius');
    assert.equal(imran.availabilityFresh, false);
    assert.equal(imran.availabilityStatus, 'unconfirmed_stale');
    assert.ok(imran.explanation.en.includes('unconfirmed'));
    assert.ok(!imran.explanation.en.includes('confirmed availability'));
    assert.ok(matches[0].score > imran.score);
  });

  it('returns cold-start widen-radius suggestions when zero matches exist locally', () => {
    const store = resetStoreForTests();
    const chemburJob = {
      ...store.jobs[0],
      id: 'job_chembur_test',
      localityId: 'loc_chembur',
    };
    const localMatches = matchWorkersForJob(chemburJob, store.workers, store.users);
    assert.equal(localMatches.length, 0);

    const coldStart = getColdStartSuggestions(chemburJob, store.workers, store.users);
    assert.equal(coldStart.hasMatchesAtBaseRadius, false);
    assert.ok(coldStart.workersWithinPlus10Km > 0);
    assert.ok(coldStart.recommendedRadiusKm !== null);
  });
});
