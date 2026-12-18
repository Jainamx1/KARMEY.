import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getEnv } from '@/lib/env';

let cachedServiceClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  const env = getEnv();
  return Boolean(
    env.KARMEY_STORAGE_MODE === 'supabase' &&
      env.NEXT_PUBLIC_SUPABASE_URL &&
      env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export function getSupabaseServiceClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (cachedServiceClient) return cachedServiceClient;
  const env = getEnv();
  cachedServiceClient = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: { persistSession: false, autoRefreshToken: false },
    }
  );
  return cachedServiceClient;
}
