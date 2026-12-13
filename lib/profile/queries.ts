import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { profileCompleteness } from "./completeness";

type Db = SupabaseClient<Database>;

export const PROFILE_FIELDS =
  "full_name, phone, city, target_role, target_roles, contract_types, mobility, remote_ok, salary_expectation_fcfa, salary_max_fcfa, availability, available_from, education_level, years_experience, avatar_path, consent_ai_at, consent_visibility" as const;

/** The signed-in user's profile, how complete it is, and a short-lived photo link. */
export async function getProfileOverview(
  db: Db,
  userId: string,
  { avatar = true }: { avatar?: boolean } = {},
) {
  const [{ data: profile }, { count: cvCount }] = await Promise.all([
    db
      .from("profiles")
      .select(PROFILE_FIELDS)
      .eq("user_id", userId)
      .maybeSingle(),
    db
      .from("cv_documents")
      .select("id", { count: "exact", head: true })
      .in("kind", ["original", "improved"]),
  ]);
  const hasCv = (cvCount ?? 0) > 0;
  const completeness = profileCompleteness({
    full_name: profile?.full_name ?? null,
    phone: profile?.phone ?? null,
    city: profile?.city ?? null,
    mobility: profile?.mobility ?? null,
    target_roles: profile?.target_roles ?? [],
    contract_types: profile?.contract_types ?? [],
    salary_expectation_fcfa: profile?.salary_expectation_fcfa ?? null,
    salary_max_fcfa: profile?.salary_max_fcfa ?? null,
    availability: profile?.availability ?? null,
    education_level: profile?.education_level ?? null,
    years_experience: profile?.years_experience ?? null,
    hasCv,
  });
  let avatarUrl: string | null = null;
  if (avatar && profile?.avatar_path) {
    const { data } = await db.storage
      .from("cv")
      .createSignedUrl(profile.avatar_path, 600);
    avatarUrl = data?.signedUrl ?? null;
  }
  return { profile, hasCv, completeness, avatarUrl };
}
