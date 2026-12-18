export type Locale = 'hi' | 'mr' | 'en';

export type UserRole = 'worker' | 'hirer' | 'admin' | 'helper';
export type UserStatus = 'active' | 'suspended' | 'deleted';

export type TradeId = 'trade_electrician' | 'trade_plumber';

export type DayOfWeek = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export type TimeWindow = 'morning' | 'afternoon' | 'evening' | 'flexible';

export type ConsentType = 'voice_processing' | 'hirer_contact' | 'notifications';

export interface User {
  id: string;
  phone: string;
  role: UserRole;
  preferredLang: Locale;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface Locality {
  id: string;
  slug: string;
  nameEn: string;
  nameHi: string;
  nameMr: string;
  parentArea: string;
  city: string;
  lat: number;
  lng: number;
  aliases: string[];
}

export interface Trade {
  id: TradeId;
  slug: 'electrician' | 'plumber';
  nameEn: string;
  nameHi: string;
  nameMr: string;
  isActive: boolean;
}

export interface Skill {
  id: string;
  tradeId: TradeId;
  slug: string;
  nameEn: string;
  nameHi: string;
  nameMr: string;
  synonyms: string[];
}

export interface WorkerAvailability {
  daysOfWeek: DayOfWeek[];
  timeWindows: TimeWindow[];
  availableToday: boolean;
  updatedAt: string;
}

export interface WorkerProfile {
  id: string;
  userId: string;
  fullName: string;
  tradeId: TradeId;
  skillIds: string[];
  needsReviewSkills: string[];
  experienceYears: number | null;
  wageMin: number | null;
  wageMax: number | null;
  wageUnit: 'day' | 'visit';
  languages: Locale[];
  bioTranscript: string;
  localityId: string;
  radiusKm: number;
  availability: WorkerAvailability;
  status: 'draft' | 'active' | 'suspended';
  contactOptIn: boolean;
  whatsappOptIn: boolean;
  notificationsOptIn: boolean;
  createdByHelperId?: string | null;
  helperOtpConfirmedAt?: string | null;
  cardSlug: string;
  createdAt: string;
  updatedAt: string;
}

export interface HirerProfile {
  id: string;
  userId: string;
  displayName: string;
  hirerType: 'household' | 'contractor' | 'society' | 'business';
  primaryLocalityId: string;
  savedWorkerIds: string[];
  createdAt: string;
  updatedAt: string;
}

export type JobStatus =
  | 'open'
  | 'shortlisted'
  | 'unlocked'
  | 'hired'
  | 'not_hired'
  | 'expired';

export interface Job {
  id: string;
  hirerId: string;
  tradeId: TradeId;
  skillIds: string[];
  title: string;
  description: string;
  localityId: string;
  preferredDate: string;
  preferredWindow: TimeWindow;
  budgetMin: number | null;
  budgetMax: number | null;
  materialsNote: string;
  status: JobStatus;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface JobApplication {
  id: string;
  jobId: string;
  workerId: string;
  status: 'interested' | 'withdrawn';
  createdAt: string;
}

export interface ContactConsent {
  id: string;
  userId: string;
  consentType: ConsentType;
  granted: boolean;
  version: string;
  consentedAt: string;
}

export interface CreditPack {
  id: string;
  slug: string;
  nameEn: string;
  credits: number;
  priceInr: number;
  isActive: boolean;
}

export interface PaymentOrder {
  id: string;
  hirerId: string;
  packId: string;
  amountInr: number;
  credits: number;
  provider: string;
  providerOrderId: string;
  upiIntentUrl: string;
  status: 'created' | 'pending' | 'paid' | 'failed';
  idempotencyKey: string;
  invoiceNumber: string;
  createdAt: string;
  verifiedAt?: string | null;
}

export type UnlockProblemReason =
  | 'wrong_number'
  | 'switched_off'
  | 'worker_unavailable'
  | 'worker_not_interested';

export interface ContactUnlock {
  id: string;
  hirerId: string;
  workerId: string;
  jobId: string;
  creditsSpent: number;
  status: 'active' | 'reversed_auto' | 'reversed_admin';
  idempotencyKey: string;
  unlockedAt: string;
  problemReportedAt?: string | null;
  problemReason?: UnlockProblemReason | null;
  resolvedAt?: string | null;
}

export interface CreditTransaction {
  id: string;
  hirerId: string;
  txType:
    | 'purchase'
    | 'unlock_debit'
    | 'reversal_auto'
    | 'reversal_admin'
    | 'admin_adjustment';
  creditsDelta: number;
  amountInr: number;
  paymentOrderId?: string | null;
  unlockId?: string | null;
  idempotencyKey: string;
  invoiceNumber?: string | null;
  note: string;
  createdAt: string;
}

export interface Engagement {
  id: string;
  jobId: string;
  hirerId: string;
  workerId: string;
  unlockId?: string | null;
  outcome: 'discussed' | 'hired' | 'not_hired' | 'completed';
  ratingEmoji?: 'happy' | 'neutral' | 'unhappy' | null;
  feedbackNote?: string | null;
  updatedAt: string;
}

export interface Report {
  id: string;
  reporterUserId: string;
  targetType: 'worker' | 'hirer' | 'job' | 'unlock';
  targetId: string;
  reason: string;
  status: 'open' | 'reviewed' | 'resolved' | 'dismissed';
  createdAt: string;
}

export interface AdminAction {
  id: string;
  adminUserId: string;
  actionType: string;
  targetType: string;
  targetId: string;
  reason: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AiUsageLog {
  id: string;
  userId: string;
  operation: 'stt' | 'extraction';
  provider: string;
  audioSeconds: number;
  inputTokens: number;
  outputTokens: number;
  estimatedCostInr: number;
  createdAt: string;
}

export interface AnalyticsEvent {
  id: string;
  eventName:
    | 'otp_sent'
    | 'otp_verified'
    | 'voice_started'
    | 'voice_finished'
    | 'profile_confirmed'
    | 'job_posted'
    | 'shortlist_viewed'
    | 'unlock_started'
    | 'payment_success';
  userId?: string;
  role?: UserRole;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface NotificationLog {
  id: string;
  workerId: string;
  channel: 'whatsapp' | 'sms' | 'push';
  eventType: 'new_matching_job' | 'contact_unlocked' | 'profile_confirmed';
  locale: Locale;
  deepLink: string;
  status: 'queued' | 'sent' | 'suppressed_consent' | 'suppressed_rate_limit';
  body: string;
  createdAt: string;
}
