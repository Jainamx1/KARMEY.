import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { extractWorkerProfileFromTranscript } from '@/lib/ai/extractor';
import { checkAiQuota, recordAiUsage } from '@/lib/ai/quotas';
import { getSessionFromCookies } from '@/lib/auth/request-session';
import { trackAnalyticsEvent } from '@/lib/observability/logger';
import { getSttProvider } from '@/lib/speech/providers';

const VoiceExtractSchema = z.object({
  localeHint: z.enum(['hi', 'mr', 'en']).default('hi'),
  sampleTranscript: z.string().max(1500).optional(),
  audioBase64: z.string().max(4_000_000).optional(),
  mimeType: z.string().max(80).optional(),
  durationSeconds: z.number().min(1).max(50).optional(),
  consentVoiceProcessing: z.boolean().refine((v) => v === true, {
    message: 'Voice processing consent is required.',
  }),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromCookies();
    const userId = session?.userId ?? 'anon_pilot_worker';

    const body = VoiceExtractSchema.parse(await req.json());
    const quota = checkAiQuota(userId);
    if (!quota.allowed) {
      return NextResponse.json(
        {
          ok: false,
          fallbackToManual: true,
          error: 'Daily voice quota exceeded. Please use manual selection buttons.',
        },
        { status: 429 }
      );
    }

    trackAnalyticsEvent('voice_started', session?.userId, session?.role, {
      localeHint: body.localeHint,
    });

    const stt = getSttProvider();
    const sttRes = await stt.transcribe({
      audioBase64: body.audioBase64,
      mimeType: body.mimeType,
      durationSeconds: body.durationSeconds,
      localeHint: body.localeHint,
      sampleTranscript: body.sampleTranscript,
    });
    // Raw audio is intentionally not retained or logged after transcription.
    recordAiUsage({
      userId,
      operation: 'stt',
      provider: sttRes.provider,
      audioSeconds: sttRes.durationSeconds,
    });

    const extraction = await extractWorkerProfileFromTranscript(
      sttRes.transcript,
      body.localeHint
    );
    recordAiUsage({
      userId,
      operation: 'extraction',
      provider: extraction.provider,
      inputTokens: extraction.inputTokens,
      outputTokens: extraction.outputTokens,
    });

    trackAnalyticsEvent('voice_finished', session?.userId, session?.role, {
      durationSeconds: sttRes.durationSeconds,
    });

    return NextResponse.json({
      ok: true,
      transcript: sttRes.transcript,
      detectedLanguage: sttRes.detectedLanguage,
      extraction,
      audioRetained: false,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Voice extraction failed' },
      { status: 400 }
    );
  }
}
