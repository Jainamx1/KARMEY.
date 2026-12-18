# KARMEY — Repository & Environment Audit

**Audit Date:** 2026-12-18  
**Workspace:** `c:\Users\jaina\Desktop\KARMEY`

## 1. Detected State at Start
- **Repository:** Empty directory (no `.git`, no `package.json`, no existing source files).
- **Runtime:** Node.js `v24.21.0`, Python `3.14.8`.
- **Package Manager:** `npm` `11.19.0` (`pnpm` is not installed).
- **Git:** `2.56.0.windows.2` (configured user: `Jainamx1 <jainam.x1@gmail.com>`).
- **Local Infra CLIs:** Neither `supabase` CLI nor `docker` is installed on the host.

## 2. Target Architecture & Stack Decisions (Per Master Prompt & Addendum v2)
- **Framework:** Next.js (App Router) + TypeScript
- **Styling & UI:** Tailwind CSS + tokenized Design System (`docs/DESIGN_SYSTEM.md`), structured cleanly so incoming UI templates can be dropped into page/component slots without refactoring domain logic.
- **Package Manager:** `npm`
- **Database & Location:** Supabase PostgreSQL + PostGIS (migrations in `supabase/migrations/`), paired with a typed repository/adapter layer + in-memory/local test store so all business logic, concurrency locks, and tests run cleanly offline in CI without live DB credentials.
- **Authentication:** Supabase Auth (Phone OTP) + India DLT SMS/Voice OTP adapter interface (with deterministic mock provider for local/CI).
- **AI & Speech:**
  - Speech-to-Text: Pluggable provider interface (Google / Bhashini adapter + local mock for CI).
  - Extraction: Gemini Flash-Lite provider interface (taxonomy-bound JSON extraction + strict schema validation + prompt-injection defense + deterministic mock for CI).
- **Payments:** India UPI-first payment gateway adapter (Razorpay/Cashfree-compatible order/webhook flow + idempotent server-side verification + local mock).
- **Hosting:** Next.js-compatible hosting (e.g., Vercel) + Supabase managed cloud.
- **Testing:** Vitest (unit & integration) + Playwright (mobile viewport E2E & screenshots).
