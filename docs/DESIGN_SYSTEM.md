# KARMEY — Design System & Tokens

## 1. Visual Direction
- **Mood:** Modern, warm, trustworthy, energetic — bridging everyday craftspeople and urban hirers.
- **Audience Split:**
  - **Worker UI (`/worker/*`):** *Zero-literacy usable.* Voice-led, icon-first, 56 px minimum tap targets, 18 px minimum body text, 1 primary bottom-thumb action per screen, pre-recorded prompt playback, zero 3D bloat (2D/light motion only).
  - **Landing & Hirer UI (`/`, `/hirer/*`):** *Premium wow.* Rich motion, interactive 3D landing hero, animated ScoreRing, 3D padlock contact unlock reveal, responsive mobile-first bottom nav + desktop refinement.
  - **Admin UI (`/admin/*`):** Clean, dense, fast, role-gated, zero 3D.

## 2. Color Tokens (`src/styles/tokens.css` & Tailwind CSS variables)
| Token | Light Mode | Dark Mode | Role |
|---|---|---|---|
| `--bg-canvas` | `#F8FAFC` | `#09111E` | App background |
| `--bg-surface` | `#FFFFFF` | `#101B2D` | Elevated card surface |
| `--bg-navy` | `#0F172A` | `#070D17` | Brand anchor, hero, header |
| `--text-primary` | `#0F172A` | `#F8FAFC` | Primary copy (WCAG AAA/AA) |
| `--text-secondary` | `#475569` | `#CBD5E1` | Muted labels (never low-contrast) |
| `--accent-spark` | `#F59E0B` | `#FBBF24` | Electric amber/saffron primary CTA & highlight |
| `--accent-spark-hover` | `#D97706` | `#F59E0B` | Pressed/hover CTA |
| `--status-success` | `#0D9488` | `#14B8A6` | Clean teal — confirmed, verified available, payment success |
| `--status-error` | `#DC2626` | `#EF4444` | Strong red — change/reject, invalid, error |
| `--status-warn` | `#EA580C` | `#FB923C` | Low-confidence AI field / unconfirmed stale availability |

*Rule:* Color is **never** the sole signal; every status pairs color with an icon and label (plus spoken readout on Worker screens).

## 3. Typography
- **Display & Latin UI:** `Plus Jakarta Sans` / system fallback.
- **Devanagari (Hindi & Marathi) + Latin Unified:** `Noto Sans Devanagari` + `Mukta` loaded via `next/font/google` with preloaded subsets and generous line-height (`1.45`–`1.6`) so matras and conjuncts never clip.
- **Worker Minimums:** Body >= `18px` (`1.125rem`), primary buttons >= `18px` bold, numbers (`₹900`, `8 yrs`) rendered prominent (`24px–32px`) for number-first comprehension.

## 4. Spacing, Radii & Touch Targets
- **Minimum Touch Target (Worker):** `56px` height/width (`min-h-[56px] min-w-[56px]`).
- **Minimum Touch Target (Hirer/General):** `48px` (`min-h-[48px]`).
- **Radii:** Cards `20px` (`rounded-2xl`), primary action buttons `16px`, pills `9999px`.

## 5. Motion & 3D Tokens (`src/lib/motion/tokens.ts`)
- **Durations:** `fast: 0.16s`, `base: 0.28s`, `slow: 0.45s`, `celebrate: 0.7s`.
- **Easings:** `springSnappy: { type: "spring", stiffness: 420, damping: 28 }`, `easeOutExpo: [0.16, 1, 0.3, 1]`.
- **Capability Tiers (`src/lib/capability/detect.ts`):**
  - `Full`: WebGL available, `deviceMemory > 2`, `!Save-Data`, `!prefers-reduced-motion` → Enables lazy 3D hero + 3D padlock + Framer Motion springs.
  - `Lite`: Low memory / `Save-Data` / no WebGL → 2D CSS/SVG fallbacks + subtle fades, zero 3D bundle loaded.
  - `Static`: `prefers-reduced-motion` or user "Lite Mode" override → Zero decorative motion; instant state transitions.

## 6. Reusable Component Inventory (`src/components/ui/`)
1. `Button` — Primary/Secondary/Success/Danger/Ghost, enforces 56px worker / 48px hirer targets, tactile press.
2. `BigChoiceCard` — Photo/icon + label + spoken audio cue, selected state ring & check badge.
3. `VoiceRecorder` — 45s countdown ring, live waveform bars, MediaRecorder cross-browser MIME fallback, mic-denied illustrated guide.
4. `StepProgress` — Dots + icons + "Step X of Y" accessible indicator.
5. `LockedField` — Blurred/masked phone pill with lock icon and unlock CTA.
6. `UnlockSheet` — 3-step bottom sheet (Confirm → Pay/Use Credit → Lazy 3D Padlock Reveal + click-to-call/WhatsApp).
7. `MatchCard` — Trade/experience/locality (`~X km away`), availability freshness badge, ScoreRing, plain-language "Why matched", Save/Repeat Hire actions.
8. `ScoreRing` — Animated SVG ring (non-judgmental fit indicator, never presented as quality guarantee).
9. `StatusPill` — Icon + color + localized status text.
10. `Toast` — Accessible live-region toast.
11. `EmptyState` — Looping 2D character illustration + clear next actions (widen radius, notify me).
12. `SpeakButton` — Persistent audio readout button on every Worker screen.
