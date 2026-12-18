import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import {
  confirmHelperWorkerByOtp,
  createHelperDraftWorkerProfile,
  normalizeIndianPhone,
  requestPhoneOtp,
  verifyPhoneOtp,
} from '@/lib/auth/otp';
import { getSharedDeviceProfiles, verifySessionToken } from '@/lib/auth/session';
import { getStore, newId, resetStoreForTests } from '@/lib/db/store';
import { checkAiQuota, recordAiUsage } from '@/lib/ai/quotas';
import { maskPhone } from '@/lib/observability/logger';
import {
  createUpiPaymentOrder,
  getGstReadyReceipt,
  verifyPaymentOrder,
} from '@/lib/payments/service';
import { deleteUserAccount, exportUserData, recordConsent } from '@/lib/privacy/dpdp';
import {
  reportUnlockProblem,
  resolveReversalAdmin,
  unlockWorkerContact,
} from '@/lib/unlocks/service';

describe('Phase 4 — Auth, OTP, Helper Mode, Payments, Unlocks & Safety', () => {
  beforeEach(() => {
    resetStoreForTests();
  });

  it('normalizes Indian phones, enforces OTP rate limits, supports voice fallback, and issues signed sessions', () => {
    assert.equal(normalizeIndianPhone('9820011101'), '+919820011101');
    assert.equal(normalizeIndianPhone('09820011101'), '+919820011101');
    assert.equal(normalizeIndianPhone('12345'), null);

    const voiceOtp = requestPhoneOtp({ phone: '9820099999', channel: 'voice' });
    assert.equal(voiceOtp.ok, true);
    assert.equal(voiceOtp.channel, 'voice');
    assert.ok(voiceOtp.devOtpPreview);

    const verified = verifyPhoneOtp({
      phone: '9820099999',
      code: voiceOtp.devOtpPreview!,
      role: 'hirer',
      displayName: 'Test Society',
    });
    assert.equal(verified.ok, true);
    assert.ok(verified.token);
    const session = verifySessionToken(verified.token);
    assert.equal(session?.role, 'hirer');

    // Rate limit after 5 OTP requests in 15 min
    for (let i = 0; i < 5; i++) {
      requestPhoneOtp({ phone: '9820088888', ipAddress: '10.0.0.5' });
    }
    const blocked = requestPhoneOtp({ phone: '9820088888', ipAddress: '10.0.0.5' });
    assert.equal(blocked.ok, false);

    // Shared device profile switching
    const shared = getSharedDeviceProfiles('+919820011101');
    assert.equal(shared.workers.length, 1);
  });

  it('prevents helper from activating a worker profile without worker OTP confirmation', () => {
    const store = getStore();
    const helperUser = {
      id: newId('usr'),
      phone: '+919820055555',
      role: 'helper' as const,
      preferredLang: 'hi' as const,
      status: 'active' as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    store.users.push(helperUser);

    const draftRes = createHelperDraftWorkerProfile({
      helperUserId: helperUser.id,
      workerPhone: '9820077777',
      fullName: 'Kishore Patil',
      tradeId: 'trade_plumber',
      localityId: 'loc_andheri_west',
      skillIds: ['skill_plumb_leak'],
      experienceYears: 5,
      wageMin: 700,
      wageMax: 850,
    });
    assert.equal(draftRes.ok, true);
    assert.equal(draftRes.worker?.status, 'draft');
    assert.equal(draftRes.worker?.contactOptIn, false);
    assert.equal(draftRes.worker?.createdByHelperId, helperUser.id);

    // Wrong OTP cannot activate
    const otpReq = requestPhoneOtp({ phone: '9820077777' });
    const badConfirm = confirmHelperWorkerByOtp({
      workerId: draftRes.worker!.id,
      workerPhone: '9820077777',
      otpCode: '000000',
      consentContact: true,
      consentNotifications: true,
    });
    assert.equal(badConfirm.ok, false);
    assert.equal(draftRes.worker?.status, 'draft');

    // Worker's valid OTP activates profile and logs consent
    const goodConfirm = confirmHelperWorkerByOtp({
      workerId: draftRes.worker!.id,
      workerPhone: '9820077777',
      otpCode: otpReq.devOtpPreview!,
      consentContact: true,
      consentNotifications: true,
    });
    assert.equal(goodConfirm.ok, true);
    assert.equal(goodConfirm.worker?.status, 'active');
    assert.ok(goodConfirm.worker?.helperOtpConfirmedAt);
  });

  it('prevents concurrent double-charge on unlock and sends worker notification', async () => {
    const store = getStore();
    const initialCredits = store.wallets.get('hir_anita');
    assert.equal(initialCredits, 3);

    const [r1, r2] = await Promise.all([
      unlockWorkerContact({
        hirerId: 'hir_anita',
        workerId: 'wrk_ramesh',
        jobId: 'job_fan_andheri',
      }),
      unlockWorkerContact({
        hirerId: 'hir_anita',
        workerId: 'wrk_ramesh',
        jobId: 'job_fan_andheri',
      }),
    ]);

    assert.equal(r1.ok, true);
    assert.equal(r2.ok, true);
    assert.equal(r1.unlock?.id, r2.unlock?.id);
    // Only 1 credit deducted despite concurrent double click!
    assert.equal(store.wallets.get('hir_anita'), 2);
    assert.equal(r1.revealedContact?.phone, '+919820011101');
    assert.ok(r1.revealedContact?.whatsappHref?.includes('wa.me/919820011101'));

    // Notification queued/sent to worker
    assert.equal(
      store.notificationLogs.some(
        (n) => n.workerId === 'wrk_ramesh' && n.eventType === 'contact_unlocked' && n.status === 'sent'
      ),
      true
    );
  });

  it('handles UPI payment order verification idempotently and produces GST-disclaimer receipt', async () => {
    const store = getStore();
    const before = store.wallets.get('hir_anita') ?? 0;

    const ordRes = createUpiPaymentOrder({
      hirerId: 'hir_anita',
      packId: 'pack_five',
      idempotencyKey: 'idem_pack_5_test',
    });
    assert.equal(ordRes.ok, true);
    assert.ok(ordRes.order?.upiIntentUrl.startsWith('upi://pay?'));

    // Verify twice idempotently (e.g. webhook + UI return)
    const v1 = await verifyPaymentOrder({ orderId: ordRes.order!.id });
    const v2 = await verifyPaymentOrder({ orderId: ordRes.order!.id });
    assert.equal(v1.ok, true);
    assert.equal(v2.ok, true);
    assert.equal(store.wallets.get('hir_anita'), before + 5);

    const receipt = getGstReadyReceipt(ordRes.order!.id);
    assert.ok(receipt?.invoiceNumber.startsWith('KRM-'));
    assert.ok(receipt?.disclaimer.includes('pending CA'));
  });

  it('processes automatic wrong-number reversals idempotently and queues admin reversals', async () => {
    const store = getStore();
    const u1 = await unlockWorkerContact({
      hirerId: 'hir_anita',
      workerId: 'wrk_ramesh',
      jobId: 'job_fan_andheri',
    });
    assert.equal(store.wallets.get('hir_anita'), 2);

    // Wrong number -> auto-reversal (idempotent on duplicate call)
    const rev1 = await reportUnlockProblem({
      unlockId: u1.unlock!.id,
      hirerId: 'hir_anita',
      reason: 'wrong_number',
    });
    const rev2 = await reportUnlockProblem({
      unlockId: u1.unlock!.id,
      hirerId: 'hir_anita',
      reason: 'wrong_number',
    });
    assert.equal(rev1.resolution, 'auto_reversed');
    assert.equal(rev2.resolution, 'auto_reversed');
    assert.equal(store.wallets.get('hir_anita'), 3);

    // Switched off -> queued for admin -> admin approves idempotently
    const u2 = await unlockWorkerContact({
      hirerId: 'hir_anita',
      workerId: 'wrk_suresh',
      jobId: 'job_fan_andheri',
    });
    assert.equal(store.wallets.get('hir_anita'), 2);

    const qRes = await reportUnlockProblem({
      unlockId: u2.unlock!.id,
      hirerId: 'hir_anita',
      reason: 'switched_off',
    });
    assert.equal(qRes.resolution, 'queued_for_admin');

    const adm1 = await resolveReversalAdmin({
      unlockId: u2.unlock!.id,
      adminUserId: 'usr_admin_1',
      approve: true,
      note: 'Verified unreachable on call check',
    });
    const adm2 = await resolveReversalAdmin({
      unlockId: u2.unlock!.id,
      adminUserId: 'usr_admin_1',
      approve: true,
      note: 'Duplicate click',
    });
    assert.equal(adm1.ok, true);
    assert.equal(adm2.ok, true);
    assert.equal(store.wallets.get('hir_anita'), 3);
  });

  it('masks PII, enforces AI daily quotas, and supports DPDP consent, export, and deletion', () => {
    assert.equal(maskPhone('+919820011101'), '+91******1101');

    for (let i = 0; i < 15; i++) {
      recordAiUsage({ userId: 'usr_worker_1', operation: 'stt', provider: 'mock', audioSeconds: 10 });
    }
    assert.equal(checkAiQuota('usr_worker_1').allowed, false);

    recordConsent({ userId: 'usr_worker_1', consentType: 'hirer_contact', granted: false });
    const store = getStore();
    assert.equal(store.workers.find((w) => w.userId === 'usr_worker_1')?.contactOptIn, false);

    const exported = exportUserData('usr_worker_1');
    assert.ok(exported);

    const delRes = deleteUserAccount('usr_worker_1');
    assert.equal(delRes.ok, true);
    assert.equal(store.users.find((u) => u.id === 'usr_worker_1')?.status, 'deleted');
    assert.equal(store.workers.find((w) => w.userId === 'usr_worker_1')?.fullName, 'Deleted Worker');
  });
});
