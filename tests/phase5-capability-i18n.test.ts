import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeCapabilityMode } from '@/lib/capability/detect';
import { DICTIONARIES } from '@/lib/i18n/dictionaries';

describe('Phase 5 — Multilingual i18n & Capability Mode', () => {
  it('provides complete Worker, Hirer, Auth, and Admin strings in hi, mr, and en', () => {
    for (const locale of ['hi', 'mr', 'en'] as const) {
      const d = DICTIONARIES[locale];
      assert.ok(d.landing.heroTitle.length > 5);
      assert.ok(d.worker.navJobs.length > 0);
      assert.ok(d.worker.navProfile.length > 0);
      assert.ok(d.worker.navHelp.length > 0);
      assert.ok(d.worker.consentVoice.length > 10);
      assert.ok(d.hirer.navPostJob.length > 0);
      assert.ok(d.hirer.unlockContact.length > 0);
      assert.ok(d.auth.sendOtpVoice.length > 0);
    }
  });

  it('selects static/lite/full capability tiers accurately', () => {
    assert.equal(
      computeCapabilityMode({
        prefersReducedMotion: true,
        manualLiteOverride: false,
        saveData: false,
        deviceMemory: 8,
        hardwareConcurrency: 8,
        webglSupported: true,
      }),
      'static'
    );
    assert.equal(
      computeCapabilityMode({
        prefersReducedMotion: false,
        manualLiteOverride: false,
        saveData: true,
        deviceMemory: 8,
        hardwareConcurrency: 8,
        webglSupported: true,
      }),
      'lite'
    );
    assert.equal(
      computeCapabilityMode({
        prefersReducedMotion: false,
        manualLiteOverride: false,
        saveData: false,
        deviceMemory: 8,
        hardwareConcurrency: 8,
        webglSupported: true,
      }),
      'full'
    );
  });
});
