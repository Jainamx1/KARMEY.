import { MUMBAI_LOCALITIES } from '@/lib/domain/seed-data';
import type { Locale, Locality } from '@/lib/domain/types';

const EARTH_RADIUS_KM = 6371;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Deterministic Haversine great-circle distance in kilometers.
 * Used in memory/unit-test mode; Postgres/Supabase uses PostGIS `karmey_distance_km`.
 */
export function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  if (a.lat === b.lat && a.lng === b.lng) return 0;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

export function getLocalityById(id: string): Locality | undefined {
  return MUMBAI_LOCALITIES.find((loc) => loc.id === id);
}

export function getLocalityDisplayName(locality: Locality, locale: Locale): string {
  if (locale === 'hi') return locality.nameHi;
  if (locale === 'mr') return locality.nameMr;
  return locality.nameEn;
}

export function formatApproxDistance(distanceKm: number, locale: Locale): string {
  const rounded = distanceKm < 1 ? 1 : Math.round(distanceKm);
  if (locale === 'hi') return `लगभग ${rounded} किमी दूर`;
  if (locale === 'mr') return `सुमारे ${rounded} किमी अंतरावर`;
  return `~${rounded} km away`;
}

export function isWithinRadiusKm(
  workerLocalityId: string,
  jobLocalityId: string,
  radiusKm: number
): { within: boolean; distanceKm: number } {
  const workerLoc = getLocalityById(workerLocalityId);
  const jobLoc = getLocalityById(jobLocalityId);
  if (!workerLoc || !jobLoc) {
    return { within: false, distanceKm: Number.POSITIVE_INFINITY };
  }
  const distanceKm = haversineKm(workerLoc, jobLoc);
  return {
    within: distanceKm <= radiusKm,
    distanceKm,
  };
}

function normalizePlaceToken(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

export interface LocalityResolution {
  localityId: string | null;
  matchedAlias: string | null;
  confidence: number;
  allMatchedIds: string[];
}

/**
 * Resolves spoken or typed text to canonical Mumbai `locality.id`s.
 * Never returns unmapped free text as an ID; returns `localityId: null`
 * so callers can present the locality picker.
 */
export function resolveLocalityFromText(rawText: string): LocalityResolution {
  const normalized = normalizePlaceToken(rawText);
  if (!normalized) {
    return { localityId: null, matchedAlias: null, confidence: 0, allMatchedIds: [] };
  }

  const hits: Array<{ id: string; alias: string; score: number }> = [];

  for (const loc of MUMBAI_LOCALITIES) {
    const candidates = [loc.nameEn, loc.nameHi, loc.nameMr, ...loc.aliases];
    // Prefer longer, more specific aliases (e.g. "andheri east" over "andheri")
    for (const rawAlias of candidates) {
      const alias = normalizePlaceToken(rawAlias);
      if (!alias) continue;
      if (normalized === alias) {
        hits.push({ id: loc.id, alias: rawAlias, score: 100 + alias.length });
      } else if (
        normalized.includes(` ${alias} `) ||
        normalized.startsWith(`${alias} `) ||
        normalized.endsWith(` ${alias}`) ||
        (alias.length >= 4 && normalized.includes(alias))
      ) {
        hits.push({ id: loc.id, alias: rawAlias, score: 80 + alias.length });
      }
    }
  }

  if (hits.length > 0) {
    hits.sort((a, b) => b.score - a.score);
    const uniqueIds = Array.from(new Set(hits.map((h) => h.id)));
    return {
      localityId: hits[0].id,
      matchedAlias: hits[0].alias,
      confidence: hits[0].score >= 100 ? 0.96 : 0.86,
      allMatchedIds: uniqueIds,
    };
  }

  // Fuzzy fallback for minor Latin typos (e.g., "andhrei", "jogeshvari", "borivli")
  const STOPWORDS = new Set(['karta', 'karto', 'rehta', 'rahta', 'rahato', 'kaam', 'kam', 'chahiye', 'available', 'madhe', 'electrician', 'plumber', 'mistri', 'experience', 'anubhav']);
  const tokens = normalized
    .split(' ')
    .filter((t) => /^[a-z]+$/.test(t) && t.length >= 6 && !STOPWORDS.has(t));
  let bestFuzzy: { id: string; alias: string; dist: number } | null = null;
  for (const token of tokens) {
    for (const loc of MUMBAI_LOCALITIES) {
      for (const rawAlias of [loc.parentArea, loc.nameEn, ...loc.aliases]) {
        const alias = normalizePlaceToken(rawAlias);
        if (!/^[a-z]+$/.test(alias) || alias.length < 6) continue;
        const maxDist = alias.length >= 8 ? 2 : 1;
        const dist = levenshtein(token, alias);
        if (dist <= maxDist && (!bestFuzzy || dist < bestFuzzy.dist)) {
          bestFuzzy = { id: loc.id, alias: rawAlias, dist };
        }
      }
    }
  }

  if (bestFuzzy) {
    return {
      localityId: bestFuzzy.id,
      matchedAlias: bestFuzzy.alias,
      confidence: bestFuzzy.dist === 1 ? 0.72 : 0.62,
      allMatchedIds: [bestFuzzy.id],
    };
  }

  return { localityId: null, matchedAlias: null, confidence: 0, allMatchedIds: [] };
}

/**
 * PostGIS SQL fragment generator for Supabase queries.
 */
export function buildPostGisRadiusFilterSql(
  jobLat: number,
  jobLng: number
): { sql: string; params: [number, number] } {
  return {
    sql: `karmey_distance_km(l.lat, l.lng, $1, $2) <= wl.radius_km`,
    params: [jobLat, jobLng],
  };
}
