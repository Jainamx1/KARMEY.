# KARMEY — Implementation Plan & Phase Reports

**Branch:** `feat/karmey-mvp`  
**Strategy:** Modular, test-driven vertical slices across 6 phases, with clean UI tokens/components ready for custom UI templates.

## Phases
1. **Phase 1 — Foundation & Project Scaffold**
   - `docs/REPOSITORY_AUDIT.md`, `docs/DEPENDENCY_DECISIONS.md`, Next.js App Router + TypeScript + Tailwind CSS, Vitest & Playwright setup, core runtime config & env validation.
2. **Phase 2 — Database Schema, Location Model & Core Domain**
   - Supabase PostgreSQL + PostGIS schema (`supabase/migrations/`), RLS policies, canonical Mumbai `localities` table (EN/HI/MR + aliases), `trades` & `skills` taxonomy, PostGIS/Haversine distance module, availability staleness logic, and typed in-memory/Supabase repository adapter.
3. **Phase 3 — Speech, AI Extraction & Deterministic Matching**
   - Pluggable STT interface (Google/Bhashini + Mock), Gemini Flash-Lite taxonomy-bound extraction (with confidence, `source_span`, prompt-injection defense, Hinglish/Devanagari/Roman number & currency normalizer), 30-transcript fixture suite (`tests/fixtures/voice_transcripts/`), deterministic hard-filter + 30/25/20/15/10 matching engine with plain-language explanations and cold-start handling.
4. **Phase 4 — Auth, OTP, Payments, Contact Unlocks, Reversals & Safety**
   - India DLT documentation & OTP rate-limited flow (voice OTP fallback, shared-device switch, Helper Mode requiring worker OTP confirmation), UPI-first payment & credit wallet, atomic concurrency-safe contact unlock, 24h "Problem with this contact" automatic/admin reversals, DPDP consent/export/delete, observability, cost quotas, notification service stub.
5. **Phase 5 — i18n, Design System, Navigation & UI Shell**
   - Pluggable i18n (`hi`, `mr`, `en`), `docs/DESIGN_SYSTEM.md`, `docs/NAVIGATION_MAP.md`, capability detector (`Full`/`Lite`/`Static`), reusable component library (incl. lazy-loaded 3D hero & 3D padlock unlock + SVG/CSS fallbacks), Worker zero-literacy voice-first routes, Hirer 5-step job wizard + shortlist + unlock sheet + credits, Shareable Karmey Card (with QR, no phone), Admin `/admin` dashboard.
6. **Phase 6 — Verification, Browser E2E, Screenshots & Final Audit**
   - Full Vitest suite + AI evaluation report (`docs/TESTING_REPORT.md`), Playwright mobile (`360x640`, `390x844`) & desktop E2E + screenshots (`docs/screenshots/`), `docs/USABILITY_CHECKLIST.md`, `docs/COPY_REVIEW.md`, production build check.

---

## Phase Reports

### Phase 1 Report — Foundation & Project Scaffold
- **Completed & Verified:**
  - Audited environment (`docs/REPOSITORY_AUDIT.md`) and recorded dependency decisions (`docs/DEPENDENCY_DECISIONS.md`), DLT/India OTP/payment notes (`docs/INDIA_OTP_DLT.md`), design system (`docs/DESIGN_SYSTEM.md`), and copy review log (`docs/COPY_REVIEW.md`).
  - Scaffolded Next.js `16.5.3` + React `19.3.1` + TypeScript + Tailwind CSS v4 on branch `feat/karmey-mvp`.
  - Configured `@next/swc-wasm-nodejs` via `scripts/run-next.mjs` and verified `next build --webpack` succeeds cleanly under Windows Application Control.
  - Added typed environment configuration (`src/lib/env.ts`) and Node 24 native TS test runner (`scripts/ts-alias-loader.mjs`).
  - Verified: `npm test` (2/2 passing), `npm run typecheck` (0 errors), `npx next build --webpack` (exit 0).
- **Incomplete / Upcoming:** Database schema, Mumbai localities, AI/matching modules, APIs, and UI routes (Phases 2–6).

### Phase 2 Report — Database Schema, Location Model & Core Domain
- **Completed & Verified:**
  - Authored `supabase/migrations/0001_initial_schema.sql` with PostgreSQL + PostGIS (`karmey_distance_km`), RLS policies, immutable `credit_transactions` ledger, `localities`, `trades`/`skills`, `worker_profiles`, `hirer_profiles`, `jobs`, `matches`, `contact_consents`, `contact_unlocks`, `payment_orders`, `engagements`, `reports`, `admin_actions`, `ai_usage_logs`, `analytics_events`, and `notification_logs`.
  - Seeded 20 canonical Mumbai localities (EN/HI/MR + aliases), Electrician & Plumber taxonomy (`src/lib/domain/seed-data.ts`), and 5 realistic Mumbai seed workers + 2 sample jobs.
  - Built unified location & distance module (`src/lib/location/geo.ts`) with Haversine + PostGIS SQL helper, multilingual/misspelling locality resolver, and null fallback for unmapped places.
  - Built configurable availability staleness & schedule evaluator (`src/lib/domain/availability.ts`) and concurrency-locked repository store (`src/lib/db/store.ts`, `src/lib/db/supabase-client.ts`).
  - Verified: `npm test` (8/8 passing across Phase 1 & Phase 2).
- **Incomplete / Upcoming:** Live Supabase connection not exercised (local memory adapter verified); Speech/AI extraction & matching engine in Phase 3.

### Phase 3 Report — Speech, AI Extraction & Deterministic Matching
- **Completed & Verified:**
  - Implemented pluggable STT providers (`src/lib/speech/providers.ts`) supporting Mock (CI), Google, and Bhashini interfaces without persisting raw audio.
  - Implemented Hinglish/Hindi/Marathi/Devanagari/Roman number & currency normalizer (`src/lib/ai/normalizer.ts`) with clause-safe context classification.
  - Implemented taxonomy-bound AI extractor (`src/lib/ai/extractor.ts`) returning `{ value, confidence, sourceSpan }` per field, strict `zod` bounds, prompt-injection stripping, out-of-taxonomy `needsReviewSkills` routing, Gemini Flash-Lite live adapter + deterministic mock, and hirer job requirement extractor with clarifying questions.
  - Created 32-transcript evaluation suite (`tests/fixtures/voice_transcripts/eval-set.json`) and verified 100% field accuracy on the fixture set.
  - Built deterministic rule-based matching engine (`src/lib/matching/engine.ts`) with hard filters, 30/25/20/15/10 weighted scoring, stale availability ranking penalty + accurate labeling, express-interest boost, multilingual plain-language explanations, and cold-start widen-radius suggestions.
  - Verified: `npm test` (12/12 passing).
- **Incomplete / Upcoming:** Live Gemini/Google/Bhashini keys not configured in CI (mocked deterministically); Auth, OTP, payments, unlock concurrency, reversals, and DPDP endpoints in Phase 4.

### Phase 4 Report — Auth, OTP, Payments, Unlocks, Reversals & Safety
- **Completed & Verified:**
  - Built India phone normalizer, sliding-window per-phone & per-IP OTP rate limiter, SMS/Voice OTP fallback, HMAC session tokens, shared-device profile lookup, and Helper Mode requiring worker OTP confirmation before profile activation (`src/lib/auth/otp.ts`, `src/lib/auth/session.ts`).
  - Built UPI-first payment order generator, server-side signature/webhook verifier, idempotent credit wallet top-up, and GST-disclaimer receipt generator (`src/lib/payments/service.ts`).
  - Built concurrency-locked contact unlock (`src/lib/unlocks/service.ts`) with daily caps, scraping anomaly flags, WhatsApp/Call links, and 24-hour "Problem with this contact" automatic (`wrong_number` / consent withdrawn) and admin-reviewed reversals.
  - Built DPDP consent ledger, data export, and account deletion/anonymization (`src/lib/privacy/dpdp.ts`), worker notification service stub (`src/lib/notifications/service.ts`), PII redacting logger + analytics funnel (`src/lib/observability/logger.ts`), and AI daily cost quotas (`src/lib/ai/quotas.ts`).
  - Verified: `npm test` (18/18 passing across Phases 1–4).
- **Incomplete / Upcoming:** Next.js API routes, i18n dictionaries, capability detector, 3D/motion modules, and Worker/Hirer/Admin UI shell (Phase 5).

### Phase 5 Report — API Routes, i18n, Design System, Navigation & UI Shell
- **Completed & Verified:**
  - Built 18 Next.js App Router API routes covering Auth/OTP/Session, Taxonomy, Worker voice-extract/profile/availability/jobs/interest, Helper draft+OTP confirmation, Hirer jobs/shortlist/unlock/problem/credits/saved/engagement, DPDP privacy, Public Karmey Card (`/api/card/[slug]`), and RBAC-gated Admin (`/api/admin/*`).
  - Implemented pluggable `hi` / `mr` / `en` dictionaries (`src/lib/i18n/`) with 1-tap switcher everywhere and persistent `SpeakButton` on Worker screens.
  - Implemented device capability detector (`Full` / `Lite` / `Static`) + manual Lite mode toggle, controlled motion tokens (`src/lib/motion/tokens.ts`), and lazy-loaded Three.js Hero & 3D Padlock unlock scenes with SVG/CSS fallbacks.
  - Built all Worker (`/worker`, `/worker/onboarding`, `/worker/profile`, `/worker/help`), Hirer (`/hirer`, `/hirer/post-job`, `/hirer/jobs`, `/hirer/credits`), Public (`/`, `/login`, `/card/[slug]`), and Admin (`/admin`) screens following `docs/NAVIGATION_MAP.md`.
  - Verified: `npm run typecheck` (0 errors), `npm test` (20/20 passing), `npm run build` (36 routes built, exit 0).
- **Incomplete / Upcoming:** Playwright browser E2E verification, mobile/desktop screenshots, bundle size measurement, and `docs/TESTING_REPORT.md` (Phase 6). Custom UI templates from the user will be integrated later when provided.

### Phase 6 Report — Verification, Browser E2E, Screenshots & Final Audit
- **Completed & Verified:**
  - Refined mobile layout (`h-dvh flex-col` scroll container + `SpeakButton` placement) after Playwright `360x640` catch so fixed/sticky bars never block CTAs or clip headers.
  - Verified `npx eslint` (0 errors, 1 warning), `npm run typecheck` (0 errors), `npm test` (20/20 passing), `npm run build` (36 routes, exit 0), and `npm run test:e2e` (6/6 passing across `360x640`, `390x844`, `1280x800`).
  - Captured 35 screenshots in `docs/screenshots/` and measured gzipped shared root JS (`170.4 KB`) and lazy Three.js (`134.4 KB`).
  - Published `docs/TESTING_REPORT.md` and `docs/USABILITY_CHECKLIST.md`.
- **Incomplete / Pending:** Live Supabase/Gemini/STT/DLT/UPI credentials, Lighthouse run, native-speaker copy review, CA/legal sign-off, and incoming UI templates from the user.
