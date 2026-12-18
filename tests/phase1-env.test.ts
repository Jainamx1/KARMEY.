import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { getAdminPhoneAllowlist, getEnv, resetEnvCacheForTests } from '@/lib/env';

describe('Phase 1 — Environment Configuration', () => {
  beforeEach(() => {
    resetEnvCacheForTests();
  });

  it('defaults to deterministic mock providers and memory storage', () => {
    const env = getEnv();
    assert.equal(env.KARMEY_STORAGE_MODE, 'memory');
    assert.equal(env.KARMEY_STT_PROVIDER, 'mock');
    assert.equal(env.KARMEY_LLM_PROVIDER, 'mock');
    assert.equal(env.KARMEY_OTP_PROVIDER, 'mock');
    assert.equal(env.KARMEY_PAYMENT_PROVIDER, 'mock');
    assert.equal(env.KARMEY_AVAILABILITY_STALE_DAYS, 7);
  });

  it('parses admin phone allowlist', () => {
    const allowlist = getAdminPhoneAllowlist();
    assert.equal(allowlist.has('+919999900000'), true);
  });
});
