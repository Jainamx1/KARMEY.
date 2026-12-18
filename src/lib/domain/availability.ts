import { getEnv } from '@/lib/env';
import type { DayOfWeek, TimeWindow, WorkerAvailability } from '@/lib/domain/types';

const JS_DAY_TO_CODE: DayOfWeek[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export function getDayOfWeekFromDate(isoDate: string): DayOfWeek {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return JS_DAY_TO_CODE[new Date().getUTCDay()];
  }
  return JS_DAY_TO_CODE[parsed.getUTCDay()];
}

export function isAvailabilityFresh(
  updatedAtIso: string,
  now: Date = new Date(),
  staleDays: number = getEnv().KARMEY_AVAILABILITY_STALE_DAYS
): boolean {
  const updatedMs = new Date(updatedAtIso).getTime();
  if (Number.isNaN(updatedMs)) return false;
  const ageDays = (now.getTime() - updatedMs) / 86_400_000;
  return ageDays <= staleDays;
}

export interface AvailabilityEvaluation {
  matchesDate: boolean;
  matchesWindow: boolean;
  isFresh: boolean;
  statusLabel: 'confirmed_available' | 'unconfirmed_stale' | 'unavailable_slot';
}

export function evaluateAvailability(
  avail: WorkerAvailability,
  jobPreferredDate: string,
  jobPreferredWindow: TimeWindow,
  now: Date = new Date(),
  staleDays?: number
): AvailabilityEvaluation {
  const fresh = isAvailabilityFresh(avail.updatedAt, now, staleDays);
  const jobDay = getDayOfWeekFromDate(jobPreferredDate);
  const todayIso = now.toISOString().slice(0, 10);

  const matchesDate =
    (jobPreferredDate === todayIso && avail.availableToday) ||
    avail.daysOfWeek.includes(jobDay);

  const matchesWindow =
    jobPreferredWindow === 'flexible' ||
    avail.timeWindows.includes('flexible') ||
    avail.timeWindows.includes(jobPreferredWindow);

  let statusLabel: AvailabilityEvaluation['statusLabel'] = 'unavailable_slot';
  if (matchesDate && matchesWindow) {
    statusLabel = fresh ? 'confirmed_available' : 'unconfirmed_stale';
  } else if (!fresh && avail.daysOfWeek.length > 0) {
    statusLabel = 'unconfirmed_stale';
  }

  return {
    matchesDate,
    matchesWindow,
    isFresh: fresh,
    statusLabel,
  };
}
