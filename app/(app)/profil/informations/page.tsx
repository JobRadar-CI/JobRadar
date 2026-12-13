import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { DemoReadOnly } from "@/components/features/profile/DemoReadOnly";
import {
  AvatarPicker,
  PersonalInfoForm,
} from "@/components/features/profile/PersonalInfoForm";
import { Card } from "@/components/ui/Card";
import { userSession } from "@/lib/applications/queries";
import { isDemoEmail } from "@/lib/demo/config";
import { getProfileOverview } from "@/lib/profile/queries";

export const metadata: Metadata = { title: "Mes informations" };

export default async function PersonalInfoPage() {
  const s = await userSession();
  if (!s) redirect("/connexion?next=/profil/informations");
  const [{ profile, avatarUrl }, { data: claims }] = await Promise.all([
    getProfileOverview(s.db, s.userId),
    s.db.auth.getClaims(),
  ]);
  const email =
    typeof claims?.claims?.email === "string" && claims.claims.email
      ? claims.claims.email
      : null;

  return (
    <>
      <ScreenHeader title="Mes informations" backHref="/profil" />
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-5 pb-8">
        {isDemoEmail(email) ? <DemoReadOnly /> : null}
        <Card>
          <h2 className="mb-3 font-display text-lg font-bold text-navy">
            Photo
          </h2>
          <AvatarPicker name={profile?.full_name ?? ""} url={avatarUrl} />
        </Card>
        <Card>
          <h2 className="mb-3 font-display text-lg font-bold text-navy">
            Coordonnées
          </h2>
          <PersonalInfoForm
            fullName={profile?.full_name ?? ""}
            phone={profile?.phone ?? null}
            email={email}
            city={profile?.city ?? ""}
          />
        </Card>
      </div>
    </>
  );
}
