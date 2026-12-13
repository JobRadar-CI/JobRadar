import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { SignOutButton } from "@/components/features/auth/SignOutButton";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import {
  DeleteAccount,
  ProfileForm,
} from "@/components/features/profile/ProfileForms";
import { Card } from "@/components/ui/Card";
import { isDemoEmail } from "@/lib/demo/config";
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
  const demo = isDemoEmail(email);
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

        <nav aria-label="Mon espace" className="flex flex-col gap-2">
          {[
            {
              href: "/profil/abonnement",
              label: "Mon abonnement",
              hint: "Gratuit ou pass, et ce que tu as utilisé",
            },
            {
              href: "/onboarding/cv-refait",
              label: "Mon CV",
              hint: "Le relire, le modifier, le télécharger",
            },
            {
              href: "/candidatures",
              label: "Mes candidatures",
              hint: "Suivi et relances",
            },
            {
              href: "/profil/notifications",
              label: "Notifications",
              hint: "Nouvelles offres et rappels de relance",
            },
            {
              href: "/hors-ligne",
              label: "Hors ligne",
              hint: "Tes offres gardées et ton CV, même sans réseau",
            },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex min-h-14 items-center justify-between gap-3 rounded-card border border-line bg-white px-4 py-3 hover:border-navy"
            >
              <span>
                <span className="block font-bold text-navy">{item.label}</span>
                <span className="block text-sm text-muted">{item.hint}</span>
              </span>
              <ChevronRight
                aria-hidden="true"
                size={20}
                className="text-muted"
              />
            </Link>
          ))}
        </nav>

        <a
          href="/api/account/export"
          download
          className="flex min-h-12 items-center justify-center rounded-full border-2 border-navy px-6 font-bold text-navy"
        >
          Télécharger mes données
        </a>

        <SignOutButton />

        {demo ? (
          <p className="text-center text-sm text-muted">
            Le compte démo ne peut pas être supprimé : il est remis à zéro
            chaque nuit.
          </p>
        ) : (
          <DeleteAccount />
        )}
      </div>
    </>
  );
}
