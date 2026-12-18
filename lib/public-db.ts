import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseEnv } from "@/lib/supabase/env";

/**
 * A cookieless anonymous client for public, cacheable reads (plans, flags, published
 * testimonials). Null when Supabase is not configured.
 */
export function publicDb() {
  const env = getSupabaseEnv();
  if (!env) return null;
  return createClient<Database>(env.url, env.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
