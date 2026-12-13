import { createClient } from "@/lib/supabase/server";
import { isDemoEmail } from "./config";

/** True when the current visitor is signed into the shared demo account. */
export async function isDemoSession(): Promise<boolean> {
  const supabase = await createClient();
  if (!supabase) return false;
  const { data } = await supabase.auth.getClaims();
  return isDemoEmail(data?.claims?.email);
}
