const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

const WORD_UNITS: Record<string, number> = {
  ek: 1, एक: 1,
  do: 2, don: 2, दो: 2, दोन: 2,
  teen: 3, tin: 3, तीन: 3,
  char: 4, chaar: 4, चार: 4,
  paanch: 5, paach: 5, panch: 5, पांच: 5, पाँच: 5, पाच: 5,
  che: 6, chhe: 6, saha: 6, छह: 6, सहा: 6,
  saat: 7, sat: 7, सात: 7,
  aath: 8, ath: 8, आठ: 8,
  nau: 9, nav: 9, नौ: 9, नऊ: 9,
  das: 10, daha: 10, दस: 10, दहा: 10,
  gyarah: 11, akra: 11, ग्यारह: 11, अकरा: 11,
  barah: 12, bara: 12, बारह: 12, बारा: 12,
  terah: 13, tera: 13, तेरह: 13, तेरा: 13,
  chaudah: 14, chauda: 14, चौदह: 14, चौदा: 14,
  pandrah: 15, pandhra: 15, पंद्रह: 15, पंधरा: 15,
  bees: 20, vis: 20, बीस: 20, वीस: 20,
  pachchees: 25, panchvis: 25, पच्चीस: 25, पंचवीस: 25,
  tees: 30, tis: 30, तीस: 30,
  one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fifteen: 15, twenty: 20,
};

const MULTIPLIERS: Record<string, number> = {
  sau: 100,
  sow: 100,
  she: 100,
  सौ: 100,
  शे: 100,
  hazaar: 1000,
  hazar: 1000,
  hajar: 1000,
  हजार: 1000,
};

export function toAsciiDigits(text: string): string {
  return text.replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch);
}

/**
 * Extracts normalized numeric mentions paired with their original transcript sourceSpan.
 */
export interface NormalizedNumberHit {
  value: number;
  sourceSpan: string;
  context: 'experience' | 'wage' | 'generic';
}

export function extractNormalizedNumbers(transcript: string): NormalizedNumberHit[] {
  const ascii = toAsciiDigits(transcript);
  const hits: NormalizedNumberHit[] = [];

  // 1. Compound word numbers like "nau sau", "ek hazaar", "पाचशे", "आठशे"
  const compoundPatterns: Array<{ regex: RegExp; compute: (m: RegExpMatchArray) => number }> = [
    {
      regex: /\b(ek|do|don|teen|char|chaar|paanch|paach|panch|che|chhe|saha|saat|aath|ath|nau|nav|das|gyarah|barah|pandrah|एक|दो|दोन|तीन|चार|पांच|पाँच|पाच|छह|सहा|सात|आठ|नौ|नऊ)\s*(sau|sow|she|सौ|शे)\b/giu,
      compute: (m) => (WORD_UNITS[m[1].toLowerCase()] ?? 0) * 100,
    },
    {
      regex: /(एक|दोन|तीन|चार|पाच|सहा|सात|आठ|नऊ)(शे)/gu,
      compute: (m) => (WORD_UNITS[m[1]] ?? 0) * 100,
    },
    {
      regex: /\b(ek|do|don|teen|एक|दो|दोन|तीन)\s*(hazaar|hazar|hajar|हजार)\b/giu,
      compute: (m) => (WORD_UNITS[m[1].toLowerCase()] ?? 1) * 1000,
    },
    {
      regex: /\b(\d+)\s*(sau|sow|सौ|hazaar|hazar|हजार)\b/giu,
      compute: (m) => Number(m[1]) * (MULTIPLIERS[m[2].toLowerCase()] ?? 1),
    },
  ];

  for (const pat of compoundPatterns) {
    for (const match of ascii.matchAll(pat.regex)) {
      const value = pat.compute(match);
      if (value > 0) {
        hits.push({ value, sourceSpan: match[0], context: classifyContext(ascii, match.index ?? 0, match[0].length) });
      }
    }
  }

  // 2. Digit numbers with optional currency / unit context
  for (const match of ascii.matchAll(/(?:₹|rs\.?|inr)?\s*(\d{1,6})(?:\s*(?:rupaye|rupees|rs|रुपये|रुपए|saal|sal|years?|yrs?|varsh|varsha|साल|वर्ष|वर्षे))?/giu)) {
    const val = Number(match[1]);
    if (!Number.isFinite(val)) continue;
    // Skip if already part of a compound multiplier like "9 sau"
    if (hits.some((h) => h.sourceSpan.includes(match[1]) && h.value >= val * 100)) continue;
    hits.push({
      value: val,
      sourceSpan: match[0].trim(),
      context: classifyContext(ascii, match.index ?? 0, match[0].length),
    });
  }

  // 3. Standalone word numbers near experience/wage keywords
  for (const match of ascii.matchAll(/([^\s.,!?]+)/gu)) {
    const token = match[1].toLowerCase();
    const num = WORD_UNITS[token];
    if (!num) continue;
    const idx = match.index ?? 0;
    const ctx = classifyContext(ascii, idx, match[0].length);
    if (ctx !== 'generic') {
      hits.push({ value: num, sourceSpan: match[0], context: ctx });
    }
  }

  return hits;
}

function classifyContext(text: string, index: number, length: number): 'experience' | 'wage' | 'generic' {
  const beforeRaw = text.slice(Math.max(0, index - 16), index).toLowerCase();
  const before = beforeRaw.split(/[.,!?\n]/).pop() ?? '';
  const afterRaw = text
    .slice(index, Math.min(text.length, index + length + 20))
    .toLowerCase();
  // Stop at sentence/clause punctuation after the matched span so next clause doesn't bleed in
  const spanOnly = text.slice(index, index + length).toLowerCase();
  const postTail = text
    .slice(index + length, Math.min(text.length, index + length + 20))
    .toLowerCase()
    .split(/[.,!?\n]/)[0] ?? '';
  const spanAndAfter = `${spanOnly}${postTail}`;

  const WAGE_RE = /(₹|\brs\.?\b|\binr\b|rupay|rupee|roz|dihadi|pagar|मजुरी|रुपय|रुपए|रुपये|रोज|दिहाड़ी|पगार|\bsau\b|\bsow\b|\bshe\b|\bhazaar\b|\bhazar\b|\bhajar\b|सौ|शे|हजार)/u;
  const EXP_RE = /(saal|sal|year|yrs|varsh|varsha|साल|वर्ष|वर्षे|experience|anubhav|अनुभव|एक्सपीरियंस)/u;

  if (WAGE_RE.test(spanOnly)) return 'wage';
  if (EXP_RE.test(spanOnly)) return 'experience';
  if (WAGE_RE.test(spanAndAfter)) return 'wage';
  if (EXP_RE.test(spanAndAfter)) return 'experience';
  if (EXP_RE.test(before)) return 'experience';
  if (WAGE_RE.test(before)) return 'wage';
  void afterRaw;
  return 'generic';
}
