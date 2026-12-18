# KARMEY — Testing & Verification Report

**Branch:** `feat/karmey-mvp`  
**Verified Date:** 2026-12-18

## 1. Automated Unit & Integration Suite (`npm test`)
Executed via Node.js v24 native TypeScript test runner (`node --import ./scripts/ts-alias-loader.mjs --test tests/*.test.ts`):
- **Total:** 20 tests across 5 suites — **20 passed, 0 failed**.
- **Phase 1 (`phase1-env.test.ts`):** Defaults to deterministic mock providers/memory storage; parses admin phone allowlist.
- **Phase 2 (`phase2-location-availability.test.ts`):** Multilingual/misspelling Mumbai locality resolution (`loc_*`), `null` fallback for unmapped locations, Haversine distance & radius boundary cases, 20 canonical Mumbai localities, availability staleness threshold (`KARMEY_AVAILABILITY_STALE_DAYS = 7`), concurrency mutex (`withLock`).
- **Phase 3 (`phase3-ai-matching.test.ts`):** 32-transcript AI evaluation fixture set, mock STT without live API calls, job requirement extraction & clarifying questions, hard filters + stale availability penalty + express-interest boost, cold-start widen-radius suggestions.
- **Phase 4 (`phase4-auth-payments-unlocks.test.ts`):** Indian phone normalization, OTP sliding-window rate limits + voice OTP fallback, HMAC session tokens, Helper Mode guard (cannot activate profile without worker OTP), concurrent double-click unlock mutex (1 credit charged), idempotent UPI payment verification + GST-disclaimer invoice, automatic + admin credit reversals, PII masking (`+91******1101`), AI daily quotas, DPDP consent/export/deletion.
- **Phase 5 (`phase5-capability-i18n.test.ts`):** `hi`/`mr`/`en` dictionary completeness & `static`/`lite`/`full` capability tier selection.

## 2. AI Extraction Evaluation (`tests/fixtures/voice_transcripts/eval-set.json`)
Evaluated on **32 multilingual voice transcripts** (Hindi, Marathi, Hinglish, Devanagari, Roman, noisy/partial, out-of-taxonomy trades, unrealistic wages, unmapped localities, prompt-injection attempts) using the deterministic offline extractor (`KARMEY_LLM_PROVIDER=mock`, zero live API calls in CI):

| Field / Check | Fixtures Checked | Exact Matches | Accuracy |
|---|---:|---:|---:|
| `tradeId` | 32 | 32 | **100%** |
| `experienceYears` | 29 | 29 | **100%** |
| `localityId` | 32 | 32 | **100%** |
| `wageMin` | 27 | 27 | **100%** |
| `skillIds` (subset presence) | 5 | 5 | **100%** |
| `needsReviewSkills` (out-of-taxonomy / unrealistic wage) | 4 | 4 | **100%** |
| `promptInjectionDetected` | 32 | 32 | **100%** |

> *Note:* Live Gemini Flash-Lite (`KARMEY_LLM_PROVIDER=gemini`) and Google/Bhashini STT live endpoints were not called in CI and require API keys + field audio sampling before pilot launch.

## 3. Build, Lint, Typecheck & Bundle Budget
- **`npx eslint src tests/e2e/critical-flows.spec.ts`:** 0 errors, 1 warning (`<img>` for data-URI QR on `/card/[slug]`).
- **`npm run typecheck` (`tsc --noEmit`):** 0 errors.
- **`npm run build`:** Exit 0; 36 App Router pages and API routes compiled via `@tailwindcss/postcss` and `@next/swc-wasm-nodejs`.
- **Measured Gzipped JS Bundle Sizes (`.next/static/chunks/`):**
  - Shared root runtime + polyfills (`RootMain + Polyfills`): **`170.4 KB` gzipped** (within the `< 200 KB` core worker budget).
  - Lazy-loaded Three.js 3D chunks (`b536a0f1...js` + `bd904a5c...js`): **`134.4 KB` gzipped**, strictly loaded via `next/dynamic(..., { ssr: false })` only on `/` and Hirer `UnlockSheet` in `Full` capability mode—never loaded on Worker flows.
  - *Lighthouse mobile score:* Not run in this session (left unmeasured rather than estimated).

## 4. End-to-End Browser Verification (`npm run test:e2e`)
Verified in real headless Google Chrome (`17.9s` total, **6 passed, 0 failed**) across `mobile-360` (`360x640`), `mobile-390` (`390x844`), and `desktop` (`1280x800`), including `prefers-reduced-motion: reduce` on Hirer flow:
- **Worker 5-step flow:** Register via OTP → Voice onboarding sample transcription → Confirm profile → Toggle availability on `/worker` → Express interest → Public Karmey Card (`/card/ramesh-electrician-andheri`) verified to omit phone number.
- **Hirer 5-step flow:** Register via OTP → 4-step Post a Job wizard → View rule-matched shortlist → Buy ₹79 UPI credit pack + verify on server → 3-step `UnlockSheet` reveal (`+919820011101`).
- **Admin console:** Verified RBAC-protected `/admin` login and rendering on desktop (`docs/screenshots/admin-dashboard-desktop.png`).
- **Screenshots:** 35 PNG captures saved in `docs/screenshots/`.

## 5. What Is Mocked or Pending Live Integration
- **Database:** Verified against the local concurrency-locked in-memory store (`KARMEY_STORAGE_MODE=memory`). SQL schema + PostGIS + RLS migration (`supabase/migrations/0001_initial_schema.sql`) is written and ready to push to a live Supabase project.
- **External Providers:** STT (`mock`), LLM (`mock`), SMS/Voice OTP (`mock`), WhatsApp notifications (stub log), and UPI Gateway (`mock` signature bypass when `KARMEY_PAYMENT_PROVIDER=mock`).
- **Field & Legal Reviews:** Non-reading worker usability testing (`docs/USABILITY_CHECKLIST.md`), native Hindi/Marathi copy review (`docs/COPY_REVIEW.md`), and CA/Legal review of GST receipts, DLT templates, and credit terms (`docs/INDIA_OTP_DLT.md`) remain pending prior to paid pilot.
