import { createClient, SupabaseClient } from '@supabase/supabase-js';

let cachedAdminClient: SupabaseClient | null = null;
let cachedKeyFingerprint = '';

function sanitizeEnvValue(value: string | undefined): string {
  return typeof value === 'string' ? value.trim() : '';
}

function isValidHttpUrl(candidate: string): boolean {
  if (!candidate) return false;
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getSupabaseEnvStatus() {
  const url = sanitizeEnvValue(process.env.SUPABASE_URL);
  const publishableKey = sanitizeEnvValue(process.env.SUPABASE_PUBLISHABLE_KEY);
  const secretKey = sanitizeEnvValue(process.env.SUPABASE_SECRET_KEY);

  const validUrl = isValidHttpUrl(url);
  const hasSecretKey = secretKey.length > 0;
  const hasPublishableKey = publishableKey.length > 0;

  return {
    configured: validUrl && hasSecretKey,
    validUrl,
    hasPublishableKey,
    hasSecretKey,
    url: validUrl ? url : '',
    publishableKey,
  };
}

export function getPublicSupabaseConfig() {
  const status = getSupabaseEnvStatus();
  return {
    configured: status.configured,
    hasUrl: status.validUrl,
    hasPublishableKey: status.hasPublishableKey,
    supabaseUrl: status.url || null,
    supabasePublishableKey: status.publishableKey || null,
  };
}

export function getServerSupabaseAdmin(): SupabaseClient | null {
  const url = sanitizeEnvValue(process.env.SUPABASE_URL);
  const secretKey = sanitizeEnvValue(process.env.SUPABASE_SECRET_KEY);

  if (!isValidHttpUrl(url) || !secretKey) {
    return null;
  }

  const fingerprint = `${url}::${secretKey.length}`;
  if (cachedAdminClient && cachedKeyFingerprint === fingerprint) {
    return cachedAdminClient;
  }

  cachedAdminClient = createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  cachedKeyFingerprint = fingerprint;
  return cachedAdminClient;
}
