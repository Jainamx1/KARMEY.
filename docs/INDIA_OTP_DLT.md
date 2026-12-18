# KARMEY — India Phone OTP, DLT & Payment Compliance Notes

> **Status:** Architectural & operational checklist. **Do not claim regulatory or tax compliance** until legal counsel and a Chartered Accountant sign off prior to the paid pilot.

## 1. DLT Registration (TRAI TCCCPR) for Transactional SMS OTP
Before sending live SMS OTPs in India (via MSG91, Kaleyra, Gupshup, or Twilio India / Supabase Auth SMS hook):
1. **Principal Entity Registration:** Register the Karmey legal entity on a telecom DLT portal (e.g., Jio TrueConnect, Airtel DLT, Vodafone Idea DLT, or BSNL).
2. **Sender ID (Header):** Register a 6-character alphabetic header (e.g., `KARMEY`) under the Service Implicit / Transactional category.
3. **Content Templates:** Register exact SMS templates with `{#var#}` placeholders, e.g.:
   - OTP Template (for Android WebOTP / SMS Retriever compatibility):
     `Your Karmey verification code is {#var#}. Valid for 5 minutes. Do not share this code.\n\n@karmey.in #{#var#}`
   - Worker Job Alert Template:
     `Karmey: Naya {#var#} kaam {#var#} mein hai. Dekhne ke liye kholein: {#var#}`
   - Worker Contact Unlocked Template:
     `Karmey: Ek hirer ne aapka number liya hai ({#var#}). Call aa sakta hai. {#var#}`
4. **Entity ID & Template IDs:** Pass `DLT_ENTITY_ID` and `DLT_TEMPLATE_ID_*` into the SMS provider adapter via server environment variables.

## 2. OTP UX & Abuse Controls Implemented
- **Android SMS Auto-Read:** Supports WebOTP (`navigator.credentials.get({ otp: { transport: ['sms'] } })`) and `autocomplete="one-time-code"` on the 6-digit large numeric input.
- **Voice-Call OTP Fallback:** Available after resend countdown if SMS fails on congested/low-signal networks.
- **Shared Family Phones:** Supports switching/selecting worker or hirer profiles on the same handset cleanly.
- **Rate Limits:** Per-phone-number and per-IP sliding-window rate limits enforced server-side.

## 3. Payments, UPI & GST Invoice Notes (Flagged for CA / Legal)
- **UPI-First Checkout:** Primary payment flow uses UPI Intent / QR (`upi://pay?...` or gateway checkout) for ₹19 / ₹79 / ₹129 packs.
- **Invoice / Receipt Records:** Every confirmed purchase writes a `credit_transactions` ledger entry and an invoice/receipt metadata record (including placeholder SAC/GST fields). **Founders must confirm GST registration thresholds, HSN/SAC codes, and invoice format with an accountant before live billing.**
- **Credit Terms (Draft — Legal Review Required):**
  - Credits are prepaid, non-transferable, and redeemable only for contact unlocks on Karmey.
  - Configurable expiry window (default 180 days from purchase, configurable in admin).
  - Automatic reversals apply for verified wrong-number or consent-withdrawn unlocks within 24 hours; all other disputes go to admin review.
