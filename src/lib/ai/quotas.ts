import { getStore, newId } from '@/lib/db/store';

export const AI_DAILY_QUOTAS = {
  perUserDailyCalls: 15,
  globalDailyCalls: 2000,
} as const;

export function checkAiQuota(userId: string, now: Date = new Date()): {
  allowed: boolean;
  reason?: 'user_quota_exceeded' | 'global_quota_exceeded';
  userCallsToday: number;
} {
  const store = getStore();
  const dayPrefix = now.toISOString().slice(0, 10);
  const todayLogs = store.aiUsageLogs.filter((l) => l.createdAt.startsWith(dayPrefix));
  const userCallsToday = todayLogs.filter((l) => l.userId === userId).length;

  if (userCallsToday >= AI_DAILY_QUOTAS.perUserDailyCalls) {
    return { allowed: false, reason: 'user_quota_exceeded', userCallsToday };
  }
  if (todayLogs.length >= AI_DAILY_QUOTAS.globalDailyCalls) {
    return { allowed: false, reason: 'global_quota_exceeded', userCallsToday };
  }
  return { allowed: true, userCallsToday };
}

export function recordAiUsage(params: {
  userId: string;
  operation: 'stt' | 'extraction';
  provider: string;
  audioSeconds?: number;
  inputTokens?: number;
  outputTokens?: number;
}): void {
  const store = getStore();
  const audioSeconds = params.audioSeconds ?? 0;
  const inputTokens = params.inputTokens ?? 0;
  const outputTokens = params.outputTokens ?? 0;

  // Approximate unit economics in INR for founder cost tracking
  const sttCost = (audioSeconds / 60) * 0.45;
  const llmCost = (inputTokens / 1_000_000) * 8.5 + (outputTokens / 1_000_000) * 34;

  store.aiUsageLogs.push({
    id: newId('ai'),
    userId: params.userId,
    operation: params.operation,
    provider: params.provider,
    audioSeconds,
    inputTokens,
    outputTokens,
    estimatedCostInr: Math.round((sttCost + llmCost) * 10000) / 10000,
    createdAt: new Date().toISOString(),
  });
}
