import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import {
  DeleteAccount,
  ProfileForm,
} from "@/components/features/profile/ProfileForms";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { signOut } from "@/lib/auth/actions";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilePage() {
  const supabase = await createClient();
  if (!supabase) redirect("/connexion?next=/profil");
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/connexion?next=/profil");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, city, phone")
    .eq("user_id", userId)
    .maybeSingle();
  const email =
    typeof claims.claims.email === "string" ? claims.claims.email : null;
  const firstName = profile?.full_name?.split(" ")[0];

  return (
    <>
      <ScreenHeader title="Ton profil" backHref="/accueil" />
      <div className="flex flex-col gap-5 px-4 pt-5 pb-8">
        <div>
          <p className="text-xs font-bold tracking-[0.14em] text-mint-700 uppercase">
            Mon compte
          </p>
          <h2 className="font-display text-2xl font-extrabold text-navy">
            {firstName ? `Salut ${firstName} 👋` : "Salut 👋"}
          </h2>
          <p className="text-muted">{email ?? profile?.phone}</p>
        </div>

        <Card>
          <h3 className="mb-3 font-display text-lg font-bold text-navy">
            Mes informations
          </h3>
          <ProfileForm
            fullName={profile?.full_name ?? ""}
            city={profile?.city ?? ""}
          />
        </Card>

        <Card tone="tip">
          <p className="text-navy">
            Ton CV, ton abonnement et tes réglages arrivent ici dans les
            prochaines étapes.
          </p>
        </Card>

        <form action={signOut}>
          <Button type="submit" variant="secondary" block>
            <LogOut aria-hidden="true" size={18} /> Me déconnecter
          </Button>
        </form>

        <DeleteAccount />
      </div>
    </>
  );
}
