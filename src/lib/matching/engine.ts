import { evaluateAvailability } from '@/lib/domain/availability';
import { SKILLS, TRADES } from '@/lib/domain/seed-data';
import type {
  Job,
  JobApplication,
  Locale,
  User,
  WorkerProfile,
} from '@/lib/domain/types';
import {
  formatApproxDistance,
  getLocalityById,
  getLocalityDisplayName,
  haversineKm,
} from '@/lib/location/geo';

export const MATCH_WEIGHTS = {
  skills: 30,
  availability: 25,
  distance: 20,
  experience: 15,
  wage: 10,
} as const;

export interface MatchBreakdown {
  skillScore: number;
  availabilityScore: number;
  distanceScore: number;
  experienceScore: number;
  wageScore: number;
  interestBoost: number;
}

export interface WorkerMatchResult {
  workerId: string;
  fullName: string;
  tradeId: WorkerProfile['tradeId'];
  tradeName: Record<Locale, string>;
  localityId: string;
  localityName: Record<Locale, string>;
  approxDistance: Record<Locale, string>;
  distanceKm: number;
  experienceYears: number | null;
  wageMin: number | null;
  wageMax: number | null;
  skillIds: string[];
  skillNamesEn: string[];
  availabilityFresh: boolean;
  availabilityStatus: 'confirmed_available' | 'unconfirmed_stale' | 'unavailable_slot';
  expressedInterest: boolean;
  score: number; // Fit indicator 0-100, never a quality guarantee
  breakdown: MatchBreakdown;
  explanation: Record<Locale, string>;
  cardSlug: string;
}

export interface ColdStartSuggestions {
  hasMatchesAtBaseRadius: boolean;
  workersWithinPlus5Km: number;
  workersWithinPlus10Km: number;
  recommendedRadiusKm: number | null;
  demandWithoutSupply: boolean;
}

export interface MatchOptions {
  now?: Date;
  staleDays?: number;
  searchRadiusOverrideKm?: number;
}

export function matchWorkersForJob(
  job: Job,
  workers: WorkerProfile[],
  users: User[],
  applications: JobApplication[] = [],
  options: MatchOptions = {}
): WorkerMatchResult[] {
  const now = options.now ?? new Date();
  const jobLocality = getLocalityById(job.localityId);
  if (!jobLocality) return [];

  const userMap = new Map(users.map((u) => [u.id, u]));
  const interestedWorkerIds = new Set(
    applications
      .filter((a) => a.jobId === job.id && a.status === 'interested')
      .map((a) => a.workerId)
  );
  const trade = TRADES.find((t) => t.id === job.tradeId);

  const results: WorkerMatchResult[] = [];

  for (const worker of workers) {
    const user = userMap.get(worker.userId);
    // Hard filter 1: active worker + active user
    if (worker.status !== 'active' || !user || user.status !== 'active') continue;
    // Hard filter 2: consent to be contacted
    if (!worker.contactOptIn) continue;
    // Hard filter 3: exact trade
    if (worker.tradeId !== job.tradeId) continue;

    const workerLocality = getLocalityById(worker.localityId);
    if (!workerLocality) continue;

    // Hard filter 4: service radius
    const distanceKm = haversineKm(workerLocality, jobLocality);
    const effectiveRadius = options.searchRadiusOverrideKm ?? worker.radiusKm;
    if (distanceKm > effectiveRadius) continue;

    // Availability evaluation
    const availEval = evaluateAvailability(
      worker.availability,
      job.preferredDate,
      job.preferredWindow,
      now,
      options.staleDays
    );

    // 1. Skill relevance (0..30)
    let skillScore = 0;
    if (job.skillIds.length === 0) {
      skillScore = worker.skillIds.length > 0 ? 22 : 15;
    } else {
      const overlap = job.skillIds.filter((id) => worker.skillIds.includes(id)).length;
      skillScore = Math.round((overlap / job.skillIds.length) * MATCH_WEIGHTS.skills);
    }

    // 2. Availability (0..25) — stale availability ranks meaningfully lower
    let availabilityScore = 4;
    if (availEval.statusLabel === 'confirmed_available') {
      availabilityScore = worker.availability.availableToday ? 25 : 22;
    } else if (availEval.statusLabel === 'unconfirmed_stale') {
      availabilityScore = 9;
    } else if (availEval.matchesDate) {
      availabilityScore = availEval.isFresh ? 14 : 6;
    }

    // 3. Distance (0..20)
    const distanceRatio = Math.max(0, 1 - distanceKm / Math.max(effectiveRadius, 1));
    const distanceScore = Math.round(distanceRatio * MATCH_WEIGHTS.distance);

    // 4. Experience (0..15)
    const expYears = worker.experienceYears ?? 0;
    const experienceScore = Math.round((Math.min(expYears, 10) / 10) * MATCH_WEIGHTS.experience);

    // 5. Wage fit (0..10)
    let wageScore = 5;
    if (job.budgetMax !== null && worker.wageMin !== null) {
      if (worker.wageMin <= job.budgetMax && (worker.wageMax ?? worker.wageMin) >= (job.budgetMin ?? 0)) {
        wageScore = 10;
      } else if (worker.wageMin <= job.budgetMax * 1.15) {
        wageScore = 6;
      } else {
        wageScore = 2;
      }
    }

    const expressedInterest = interestedWorkerIds.has(worker.id);
    const interestBoost = expressedInterest ? 5 : 0;

    const rawTotal =
      skillScore +
      availabilityScore +
      distanceScore +
      experienceScore +
      wageScore +
      interestBoost;
    const score = Math.min(100, Math.max(0, rawTotal));

    const matchedSkillNamesEn = worker.skillIds
      .filter((id) => job.skillIds.length === 0 || job.skillIds.includes(id))
      .map((id) => SKILLS.find((s) => s.id === id)?.nameEn)
      .filter((n): n is string => Boolean(n));

    const skillTextEn =
      matchedSkillNamesEn.length > 0
        ? `matches ${matchedSkillNamesEn.slice(0, 2).join(', ')}`
        : `covers ${trade?.nameEn ?? 'requested'} tasks`;

    const availTextEn =
      availEval.statusLabel === 'confirmed_available'
        ? 'confirmed availability'
        : availEval.statusLabel === 'unconfirmed_stale'
          ? 'availability unconfirmed (not updated recently)'
          : 'partial schedule match';

    const availTextHi =
      availEval.statusLabel === 'confirmed_available'
        ? 'उपलब्धता कन्फर्म है'
        : availEval.statusLabel === 'unconfirmed_stale'
          ? 'उपलब्धता हाल ही में अपडेट नहीं हुई है'
          : 'समय आंशिक रूप से मेल खाता है';

    const availTextMr =
      availEval.statusLabel === 'confirmed_available'
        ? 'उपलब्धता निश्चित आहे'
        : availEval.statusLabel === 'unconfirmed_stale'
          ? 'उपलब्धता अलीकडे अद्यतनित केलेली नाही'
          : 'वेळ अंशतः जुळते';

    const distEn = formatApproxDistance(distanceKm, 'en');
    const distHi = formatApproxDistance(distanceKm, 'hi');
    const distMr = formatApproxDistance(distanceKm, 'mr');

    const interestTagEn = expressedInterest ? ' Expressed interest in this job.' : '';
    const interestTagHi = expressedInterest ? ' इन्होंने इस काम में रुचि दिखाई है।' : '';
    const interestTagMr = expressedInterest ? ' त्यांनी या कामात स्वारस्य दाखवले आहे.' : '';

    results.push({
      workerId: worker.id,
      fullName: worker.fullName,
      tradeId: worker.tradeId,
      tradeName: {
        en: trade?.nameEn ?? 'Skilled Worker',
        hi: trade?.nameHi ?? 'कारीगर',
        mr: trade?.nameMr ?? 'कामगार',
      },
      localityId: worker.localityId,
      localityName: {
        en: getLocalityDisplayName(workerLocality, 'en'),
        hi: getLocalityDisplayName(workerLocality, 'hi'),
        mr: getLocalityDisplayName(workerLocality, 'mr'),
      },
      approxDistance: { en: distEn, hi: distHi, mr: distMr },
      distanceKm,
      experienceYears: worker.experienceYears,
      wageMin: worker.wageMin,
      wageMax: worker.wageMax,
      skillIds: worker.skillIds,
      skillNamesEn: worker.skillIds
        .map((id) => SKILLS.find((s) => s.id === id)?.nameEn)
        .filter((n): n is string => Boolean(n)),
      availabilityFresh: availEval.isFresh,
      availabilityStatus: availEval.statusLabel,
      expressedInterest,
      score,
      breakdown: {
        skillScore,
        availabilityScore,
        distanceScore,
        experienceScore,
        wageScore,
        interestBoost,
      },
      explanation: {
        en: `Suggested because ${worker.fullName} ${skillTextEn}, works near ${workerLocality.nameEn} (${distEn}), and has ${availTextEn}.${interestTagEn}`,
        hi: `${worker.fullName} ${workerLocality.nameHi} (${distHi}) के पास काम करते हैं और उनकी ${availTextHi}।${interestTagHi}`,
        mr: `${worker.fullName} ${workerLocality.nameMr} (${distMr}) येथे काम करतात आणि त्यांची ${availTextMr}.${interestTagMr}`,
      },
      cardSlug: worker.cardSlug,
    });
  }

  // Deterministic ranking: score desc, fresh availability first, distance asc
  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.availabilityFresh !== b.availabilityFresh) {
      return a.availabilityFresh ? -1 : 1;
    }
    return a.distanceKm - b.distanceKm;
  });

  return results;
}

export function getColdStartSuggestions(
  job: Job,
  workers: WorkerProfile[],
  users: User[],
  applications: JobApplication[] = []
): ColdStartSuggestions {
  const base = matchWorkersForJob(job, workers, users, applications);
  if (base.length > 0) {
    return {
      hasMatchesAtBaseRadius: true,
      workersWithinPlus5Km: base.length,
      workersWithinPlus10Km: base.length,
      recommendedRadiusKm: null,
      demandWithoutSupply: false,
    };
  }

  const plus5 = matchWorkersForJob(job, workers, users, applications, {
    searchRadiusOverrideKm: 10,
  });
  const plus10 = matchWorkersForJob(job, workers, users, applications, {
    searchRadiusOverrideKm: 18,
  });

  return {
    hasMatchesAtBaseRadius: false,
    workersWithinPlus5Km: plus5.length,
    workersWithinPlus10Km: plus10.length,
    recommendedRadiusKm: plus5.length > 0 ? 10 : plus10.length > 0 ? 18 : null,
    demandWithoutSupply: plus10.length === 0,
  };
}
