import { getStore, newId } from '@/lib/db/store';
import type { ConsentType, ContactConsent } from '@/lib/domain/types';

export const CURRENT_CONSENT_VERSION = 'v1.0';

export function recordConsent(params: {
  userId: string;
  consentType: ConsentType;
  granted: boolean;
  version?: string;
}): ContactConsent {
  const store = getStore();
  const nowIso = new Date().toISOString();
  const entry: ContactConsent = {
    id: newId('cns'),
    userId: params.userId,
    consentType: params.consentType,
    granted: params.granted,
    version: params.version ?? CURRENT_CONSENT_VERSION,
    consentedAt: nowIso,
  };
  store.consents.push(entry);

  const worker = store.workers.find((w) => w.userId === params.userId);
  if (worker) {
    if (params.consentType === 'hirer_contact') worker.contactOptIn = params.granted;
    if (params.consentType === 'notifications') worker.notificationsOptIn = params.granted;
    worker.updatedAt = nowIso;
  }
  return entry;
}

export function exportUserData(userId: string): Record<string, unknown> | null {
  const store = getStore();
  const user = store.users.find((u) => u.id === userId);
  if (!user) return null;

  const workerProfiles = store.workers.filter((w) => w.userId === userId);
  const hirerProfiles = store.hirers.filter((h) => h.userId === userId);
  const consents = store.consents.filter((c) => c.userId === userId);
  const applications = store.applications.filter((a) =>
    workerProfiles.some((w) => w.id === a.workerId)
  );

  return {
    exportedAt: new Date().toISOString(),
    user,
    workerProfiles,
    hirerProfiles,
    consents,
    applications,
  };
}

/**
 * DPDP-aligned deletion: marks user deleted, scrubs PII from profiles,
 * revokes contact opt-in, and preserves anonymized financial ledger entries.
 */
export function deleteUserAccount(userId: string): { ok: boolean; error?: string } {
  const store = getStore();
  const user = store.users.find((u) => u.id === userId);
  if (!user) return { ok: false, error: 'User not found.' };

  const nowIso = new Date().toISOString();
  user.status = 'deleted';
  user.phone = `deleted_${user.id}`;
  user.deletedAt = nowIso;
  user.updatedAt = nowIso;

  for (const w of store.workers) {
    if (w.userId === userId) {
      w.fullName = 'Deleted Worker';
      w.bioTranscript = '';
      w.status = 'suspended';
      w.contactOptIn = false;
      w.whatsappOptIn = false;
      w.notificationsOptIn = false;
      w.updatedAt = nowIso;
    }
  }

  for (const h of store.hirers) {
    if (h.userId === userId) {
      h.displayName = 'Deleted Hirer';
      h.savedWorkerIds = [];
      h.updatedAt = nowIso;
    }
  }

  return { ok: true };
}
