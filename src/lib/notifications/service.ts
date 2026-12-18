import { getStore, newId } from '@/lib/db/store';
import type { Locale, NotificationLog } from '@/lib/domain/types';
import { logStructured } from '@/lib/observability/logger';

const DAILY_WORKER_NOTIFICATION_CAP = 5;

function buildNotificationCopy(
  eventType: NotificationLog['eventType'],
  locale: Locale,
  context: { localityName?: string; jobTitle?: string }
): string {
  if (eventType === 'contact_unlocked') {
    if (locale === 'hi') {
      return 'Karmey: Ek hirer ne aapka number liya hai. Call aa sakta hai. Kripya jawab dein.';
    }
    if (locale === 'mr') {
      return 'Karmey: Eka hirer ne tumcha number ghetla aahe. Call yeu shakto.';
    }
    return 'Karmey: A hirer unlocked your contact. Expect a call shortly.';
  }
  if (eventType === 'new_matching_job') {
    const area = context.localityName || 'Mumbai';
    if (locale === 'hi') {
      return `Karmey: ${area} mein naya kaam aaya hai. Dekhne ke liye app kholein.`;
    }
    if (locale === 'mr') {
      return `Karmey: ${area} madhe navin kam aale aahe. App ughada.`;
    }
    return `Karmey: New matching job near ${area}. Open Karmey to view.`;
  }
  if (locale === 'hi') {
    return 'Karmey: Aapki profile confirm ho gayi hai. Ab aapko kaam ke mauke milenge.';
  }
  if (locale === 'mr') {
    return 'Karmey: Tumchi profile confirm jhali aahe. Aata kamachi mahiti milel.';
  }
  return 'Karmey: Your worker profile is confirmed and active.';
}

export function sendWorkerNotification(params: {
  workerId: string;
  eventType: NotificationLog['eventType'];
  channel?: NotificationLog['channel'];
  deepLink: string;
  context?: { localityName?: string; jobTitle?: string };
}): NotificationLog | null {
  const store = getStore();
  const worker = store.workers.find((w) => w.id === params.workerId);
  if (!worker) return null;

  const user = store.users.find((u) => u.id === worker.userId);
  const locale = user?.preferredLang ?? 'hi';
  const channel = params.channel ?? (worker.whatsappOptIn ? 'whatsapp' : 'sms');
  const body = buildNotificationCopy(params.eventType, locale, params.context ?? {});
  const todayPrefix = new Date().toISOString().slice(0, 10);

  let status: NotificationLog['status'] = 'sent';
  if (!worker.notificationsOptIn) {
    status = 'suppressed_consent';
  } else {
    const sentToday = store.notificationLogs.filter(
      (n) =>
        n.workerId === worker.id &&
        n.createdAt.startsWith(todayPrefix) &&
        n.status === 'sent'
    ).length;
    if (sentToday >= DAILY_WORKER_NOTIFICATION_CAP) {
      status = 'suppressed_rate_limit';
    }
  }

  const log: NotificationLog = {
    id: newId('ntf'),
    workerId: worker.id,
    channel,
    eventType: params.eventType,
    locale,
    deepLink: params.deepLink,
    status,
    body,
    createdAt: new Date().toISOString(),
  };

  store.notificationLogs.push(log);
  logStructured('info', 'worker_notification_processed', {
    workerId: worker.id,
    channel,
    eventType: params.eventType,
    status,
  });
  return log;
}
