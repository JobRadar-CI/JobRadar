import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PasswordSignInForm } from "@/components/features/auth/PasswordSignInForm";
import { SignOutButton } from "@/components/features/auth/SignOutButton";
import { ThemeChoice } from "@/components/features/theme/ThemeSwitch";
import { RadarMark } from "@/components/ui/Logo";
import { isStaffVisitor } from "@/lib/admin/guard";
import { userSession } from "@/lib/applications/queries";
import { safeNextPath } from "@/lib/validation/auth";

export const metadata: Metadata = {
  title: "Administration",
  robots: { index: false, follow: false },
};

/** Sign-in of the team: e-mail and password, then the two-step code. */
export default async function AdminSignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  if (await isStaffVisitor()) redirect("/admin");
  const signedIn = Boolean(await userSession());
  const next = safeNextPath((await searchParams).next, "/admin");
  return (
    <div className="admin-theme grid min-h-dvh place-items-center bg-bg px-4 py-10 text-navy">
      <main className="admin-card flex w-full max-w-md animate-rise flex-col gap-5 p-6">
        <div className="flex items-center gap-3">
          <RadarMark size={44} />
          <h1 className="font-display text-2xl font-extrabold text-navy">
            Espace administrateur
          </h1>
        </div>
        {signedIn ? (
          <>
            <p className="text-muted">
              Le compte avec lequel tu es connecté n’a pas accès à
              l’administration. Déconnecte-toi, puis reviens sur cette page avec
              le compte administrateur.
            </p>
            <SignOutButton />
          </>
        ) : (
          <>
            <PasswordSignInForm next={next} />
            <p className="text-sm text-muted">
              Pas encore de mot de passe ?{" "}
              <Link
                href="/connexion?next=%2Fprofil%2Fmot-de-passe"
                className="font-semibold text-blue underline"
              >
                Reçois un lien par e-mail
              </Link>
              , puis choisis-en un.
            </p>
          </>
        )}
        <ThemeChoice />
      </main>
    </div>
  );
}
