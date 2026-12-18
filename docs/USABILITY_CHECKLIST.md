# KARMEY — Usability & Zero-Literacy Walkthrough Checklist

> **Rule (Addendum v2, Section D8):** Only mark steps as passed when actually verified. Human non-reading worker field testing is marked **Pending Field Test** until conducted with real workers in Phase 1/5.

## 1. Non-Reading Worker Flow (Voice-First, 56px+ Targets, Audio Readout)
| Step | Requirement | Automated Browser Check (Playwright) | Human Non-Reader Field Check |
|---|---|---|---|
| 1. Register | Mobile OTP + Voice fallback, 6-digit large input, WebOTP | Tested at `360x640` & `390x844` | Pending Field Test |
| 2. Voice Onboarding | Consent + 45s countdown ring + sample/mic capture + Trade cards | Tested at `360x640` & `390x844` | Pending Field Test |
| 3. Confirm Profile | Icon cards + Green Tick / Red Cross + Locality picker + Steppers | Tested at `360x640` & `390x844` | Pending Field Test |
| 4. Mark Available | 1-tap "Available today" toggle on Worker Home (`/worker`) | Tested at `360x640` & `390x844` | Pending Field Test |
| 5. Express Interest | 1-tap "I am interested" on nearby matching job | Tested at `360x640` & `390x844` | Pending Field Test |

## 2. Hirer Flow (Post Job → Shortlist → Credits → Unlock)
| Step | Requirement | Automated Browser Check (Playwright) | Human Pilot Check |
|---|---|---|---|
| 1. Register | Phone OTP login as Hirer | Tested (`360x640`, `390x844`, `1280x800`) | Pending Pilot |
| 2. Post Job | <= 4-step wizard + quick parse + Mumbai locality + date/window | Tested (`360x640`, `390x844`, `1280x800`) | Pending Pilot |
| 3. View Shortlist | Rule-based ScoreRing, plain-language explanation, masked phone, compare view | Tested (`360x640`, `390x844`, `1280x800`) | Pending Pilot |
| 4. Buy Credits | UPI pack order + server-side verification + GST-disclaimer invoice | Tested (`360x640`, `390x844`, `1280x800`) | Pending Pilot |
| 5. Unlock Contact | 3-step `UnlockSheet` + padlock reveal + Call/WhatsApp links | Tested (`360x640`, `390x844`, `1280x800`) | Pending Pilot |
