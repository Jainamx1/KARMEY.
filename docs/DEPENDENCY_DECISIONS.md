# KARMEY — Dependency Decisions

Per Addendum v2 (Section 0, Rule 2), all dependencies beyond the base Next.js/TypeScript/Tailwind stack—especially for UI, motion, 3D, audio, validation, QR, and testing—are documented here with their rationale, estimated client bundle impact, and lazy-loading strategy.

| Package | Category | Reason | Est. Client Bundle (gzip) | Lazy-Loading & Fallback Plan |
|---|---|---|---:|---|
| `zod` | Schema & Validation | Strict server-side validation for AI extraction, API payloads, env config, and prompt-injection defense | ~14 KB (shared/server-heavy) | Imported primarily in server API routes and validation modules; minimal client footprint. |
| `lucide-react` | UI Icons | Clean, high-contrast iconography for zero-literacy Worker UI, Hirer cards, and Admin dashboard | Tree-shaken (~4–8 KB used) | Direct named icon imports only (`import { Mic, Phone } from 'lucide-react'`). |
| `framer-motion` | Motion System | Controlled shared motion variants, spring physics, score ring animations, bottom sheets, confetti/stamp transitions | ~32 KB (with `LazyMotion` + `domAnimation`) | Wrap app in `<LazyMotion features={domAnimation}>`; disable or reduce automatically under `prefers-reduced-motion` and `Lite` / `Static` capability modes. |
| `three` + `@types/three` | Selective 3D | Lightweight interactive 3D hero sparks/card and Hirer 3D padlock unlock moment (avoids R3F React peer-dep bloat on React 19) | ~130 KB | **Strictly lazy-loaded** via `next/dynamic(..., { ssr: false })` ONLY on Landing hero and Hirer 3D padlock unlock sheet when capability mode is `Full`. Never loaded on Worker critical paths; falls back to SVG/CSS in `Lite`/`Static` modes. |
| `qrcode` + `@types/qrcode` | Shareable Karmey Card | Generates offline/instant QR codes for the worker's public Karmey Card (without exposing phone numbers) | ~10 KB | Lazy-loaded on the Karmey Card view/modal only. |
| `@supabase/supabase-js` | Database & Auth | Typed Supabase client for Postgres/PostGIS, Auth, and Storage | ~38 KB | Server-side API routes use service/anon clients; client only loads if live Supabase mode is active. |
| `node:test` (built-in) | Testing (Node 24) | Zero-binary native TypeScript test runner (`scripts/ts-alias-loader.mjs` resolves `@/` aliases; avoids native `.node` binding issues with Rolldown/Vitest under Windows Application Control) | 0 KB (runtime) | Dev/CI only. |
| `@playwright/test` | E2E Testing (Dev) | Mobile viewport (`360x640`, `390x844`) & desktop browser verification + automated screenshot capture | 0 KB (devDependency) | Dev/CI only. |

## Worker App JS Budget Guardrails
- Worker core routes (`/worker`, `/worker/onboarding`, `/worker/profile`, `/worker/help`) must **never** import `three`.
- Motion uses `LazyMotion` and respects `Save-Data`, low `deviceMemory` (`<= 2` GB), `hardwareConcurrency <= 4`, and `prefers-reduced-motion`.
- Total first-load JS for Worker core flows targets **< 200 KB gzipped** (verified via `next build` output in `docs/TESTING_REPORT.md`).
