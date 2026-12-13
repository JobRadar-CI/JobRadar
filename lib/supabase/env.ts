/**
 * Public Supabase settings. Returns null when the environment is not configured
 * (e.g. CI, or production before its database is ready) so pages can degrade gracefully.
 */
export function getSupabaseEnv(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}

/** Phone OTP needs an SMS/WhatsApp provider configured in Supabase (see docs/PROGRESS.md). */
export function isPhoneAuthEnabled() {
  return process.env.NEXT_PUBLIC_AUTH_PHONE_ENABLED === "true";
}
