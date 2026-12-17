import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { SearchPrefsForm } from "@/components/features/profile/SearchPrefsForm";
import { userSession } from "@/lib/applications/queries";
import { PROFILE_FIELDS } from "@/lib/profile/queries";

export const metadata: Metadata = { title: "Ma recherche" };

const text = (v: number | string | null | undefined) =>
  v === null || v === undefined ? "" : String(v);

export default async function SearchPrefsPage() {
  const s = await userSession();
  if (!s) redirect("/connexion?next=/profil/recherche");
  const { data: p } = await s.db
    .from("profiles")
    .select(PROFILE_FIELDS)
    .eq("user_id", s.userId)
    .maybeSingle();

  return (
    <>
      <ScreenHeader title="Ma recherche" backHref="/profil" />
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-5 pb-8">
        <p className="text-muted">
          Dis à Radar ce que tu cherches : tes offres et leurs scores s’adaptent
          à tes réponses.
        </p>
        <SearchPrefsForm
          initial={{
            targetRoles: p?.target_roles?.length
              ? p.target_roles
              : p?.target_role
                ? [p.target_role]
                : [],
            contracts: p?.contract_types ?? [],
            city: p?.city ?? "",
            mobility: p?.mobility ?? "",
            remoteOk: p?.remote_ok ?? false,
            salaryMin: text(p?.salary_expectation_fcfa),
            salaryMax: text(p?.salary_max_fcfa),
            availability: p?.availability ?? "",
            availableFrom: p?.available_from ?? "",
            education: p?.education_level ?? "",
            yearsExperience: text(p?.years_experience),
          }}
        />
      </div>
    </>
  );
}
