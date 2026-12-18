# KARMEY — Navigation Map & Screen Inventory

## 1. Public & Auth Routes
| Route | Audience | Purpose |
|---|---|---|
| `/` | Public | Landing page with lazy 3D Hero (`Full` mode) / SVG fallback (`Lite`/`Static`), Worker & Hirer CTAs, trust rules |
| `/login` | All | Phone OTP login (SMS + Voice OTP fallback), WebOTP auto-read, 6-digit large input, Role selector (`worker`, `hirer`, `helper`, `admin`) |
| `/card/[slug]` | Public | Shareable Karmey Card with QR code (name, trade, experience, Mumbai area — **never displays phone number**) |

## 2. Worker App (Bottom Bar: 3 Items + Floating Mic + Persistent Listen Button)
| Bottom Nav / Entry | Route | Purpose |
|---|---|---|
| **Kaam / Jobs** (Item 1) | `/worker` | Home: 1-tap "Available today" toggle, nearby matching jobs, 1-tap Express Interest |
| **Floating Mic CTA** | `/worker/onboarding` | Voice-led 5-step onboarding (Consents → 45s Voice/Trade Pick → AI Extract → Green Tick/Red Cross Icon Confirmation + Locality Picker → Karmey Card) |
| **Meri Profile** (Item 2) | `/worker/profile` | Profile summary, Shareable Karmey Card link, DPDP consent toggles, Lite Mode toggle, Export/Delete |
| **Madad / Help** (Item 3) | `/worker/help` | Spoken audio help, support call, and Assisted Onboarding (Helper Mode with worker OTP confirmation) |

## 3. Hirer App (Bottom Bar: 4 Items, Center = Post a Job)
| Bottom Nav / Entry | Route | Purpose |
|---|---|---|
| **Home** (Item 1) | `/hirer` | Credit balance badge, active jobs summary, quick shortlist links |
| **Post a Job** (Center Primary) | `/hirer/post-job` | 4-step wizard + smart voice/text parse + clarifying questions |
| **My Jobs** (Item 3) | `/hirer/jobs` | Job switcher, rule-matched Shortlist cards + Compare view (up to 3), Cold-start widen radius, 3-step `UnlockSheet` (lazy 3D padlock), 24h Problem button, 3-emoji outcome feedback |
| **Credits** (Item 4) | `/hirer/credits` | Balance, ₹19/₹79/₹129 UPI packs, UPI Intent + server verification, GST-disclaimer receipts & ledger |

## 4. Admin Console (Separate Route Group, Not in Public Nav)
| Route | Guard | Purpose |
|---|---|---|
| `/admin` | Server RBAC (`role === 'admin'`) | Zero-3D dense ops console: Workers & `needsReviewSkills`, Jobs & cold-start demand-without-supply, Reversals & Credit adjustments, Funnel & AI Cost metrics |
