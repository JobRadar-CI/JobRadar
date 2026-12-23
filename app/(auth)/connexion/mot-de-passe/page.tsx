import type { Metadata } from "next";
import Link from "next/link";
import { PasswordSignInForm } from "@/components/features/auth/PasswordSignInForm";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { safeNextPath } from "@/lib/validation/auth";

export const metadata: Metadata = {
  title: "Connexion avec mot de passe",
  robots: { index: false },
};

export default async function PasswordSignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <>
      <ScreenHeader title="Me connecter" backHref="/connexion" />
      <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-6">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-2xl font-extrabold text-navy">
            Connexion avec mot de passe
          </h1>
          <p className="text-base text-muted">
            Choisis ton mot de passe dans ton profil. Tu n’en as pas encore ?
            Connecte-toi avec le{" "}
            <Link
              href="/connexion"
              className="font-semibold text-blue underline"
            >
              lien reçu par e-mail
            </Link>
            .
          </p>
        </div>
        <PasswordSignInForm next={safeNextPath(next, "/accueil")} />
      </div>
    </>
  );
}
