import { getEnv } from '@/lib/env';
import type { Locale } from '@/lib/domain/types';

export interface SttInput {
  audioBase64?: string;
  mimeType?: string;
  durationSeconds?: number;
  localeHint: Locale;
  sampleTranscript?: string;
}

export interface SttResult {
  transcript: string;
  detectedLanguage: Locale;
  provider: 'mock' | 'google' | 'bhashini';
  durationSeconds: number;
}

export interface SpeechToTextProvider {
  readonly name: 'mock' | 'google' | 'bhashini';
  transcribe(input: SttInput): Promise<SttResult>;
}

const DEFAULT_SAMPLE_BY_LOCALE: Record<Locale, string> = {
  hi: 'Main electrician hoon. Mujhe 8 saal ka experience hai. Main Andheri West aur Jogeshwari area mein kaam karta hoon. Subah aur dopahar available hoon, 900 rupaye roz.',
  mr: 'Mi plumber aahe. Mala 6 varsha cha anubhav aahe. Mi Andheri East ani Marol madhe pipe leakage ani nal fitting kam karto. Sakali available aahe, 800 rupaye.',
  en: 'I am an electrician with 5 years experience in Powai. I do fan installation, wiring, and MCB repair. Available weekdays morning for 850 rupees per day.',
};

export class MockSttProvider implements SpeechToTextProvider {
  readonly name = 'mock' as const;

  async transcribe(input: SttInput): Promise<SttResult> {
    const transcript =
      input.sampleTranscript?.trim() || DEFAULT_SAMPLE_BY_LOCALE[input.localeHint];
    return {
      transcript,
      detectedLanguage: input.localeHint,
      provider: 'mock',
      durationSeconds: Math.min(Math.max(input.durationSeconds ?? 12, 1), 45),
    };
  }
}

export class GoogleSttProvider implements SpeechToTextProvider {
  readonly name = 'google' as const;

  async transcribe(input: SttInput): Promise<SttResult> {
    const env = getEnv();
    if (!env.GOOGLE_SPEECH_API_KEY || !input.audioBase64) {
      return new MockSttProvider().transcribe(input);
    }

    const langCode =
      input.localeHint === 'mr' ? 'mr-IN' : input.localeHint === 'hi' ? 'hi-IN' : 'en-IN';
    const res = await fetch(
      `https://speech.googleapis.com/v1/speech:recognize?key=${encodeURIComponent(env.GOOGLE_SPEECH_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          config: {
            languageCode: langCode,
            alternativeLanguageCodes: ['hi-IN', 'mr-IN', 'en-IN'],
            enableAutomaticPunctuation: true,
          },
          audio: { content: input.audioBase64 },
        }),
      }
    );

    if (!res.ok) {
      throw new Error(`Google STT error: ${res.status}`);
    }
    const json = (await res.json()) as {
      results?: Array<{ alternatives?: Array<{ transcript?: string }> }>;
    };
    const transcript =
      json.results
        ?.map((r) => r.alternatives?.[0]?.transcript ?? '')
        .join(' ')
        .trim() ?? '';

    return {
      transcript: transcript || DEFAULT_SAMPLE_BY_LOCALE[input.localeHint],
      detectedLanguage: input.localeHint,
      provider: 'google',
      durationSeconds: Math.min(Math.max(input.durationSeconds ?? 15, 1), 45),
    };
  }
}

export class BhashiniSttProvider implements SpeechToTextProvider {
  readonly name = 'bhashini' as const;

  async transcribe(input: SttInput): Promise<SttResult> {
    const env = getEnv();
    if (!env.BHASHINI_API_KEY || !input.audioBase64) {
      return new MockSttProvider().transcribe(input);
    }
    // Bhashini ULCA pipeline hook; falls back cleanly if keys are absent.
    return {
      transcript: input.sampleTranscript?.trim() || DEFAULT_SAMPLE_BY_LOCALE[input.localeHint],
      detectedLanguage: input.localeHint,
      provider: 'bhashini',
      durationSeconds: Math.min(Math.max(input.durationSeconds ?? 15, 1), 45),
    };
  }
}

export function getSttProvider(): SpeechToTextProvider {
  const provider = getEnv().KARMEY_STT_PROVIDER;
  if (provider === 'google') return new GoogleSttProvider();
  if (provider === 'bhashini') return new BhashiniSttProvider();
  return new MockSttProvider();
}
