import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/features/auth/AuthForm";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { isPhoneAuthEnabled } from "@/lib/supabase/env";
import { safeNextPath } from "@/lib/validation/auth";

export const metadata: Metadata = { title: "Me connecter" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; erreur?: string }>;
}) {
  const { next, erreur } = await searchParams;
  return (
    <>
      <ScreenHeader title="Me connecter" backHref="/" />
      <AuthForm
        mode="login"
        phoneEnabled={isPhoneAuthEnabled()}
        next={safeNextPath(next, "/accueil")}
        initialError={
          erreur === "lien"
            ? "Ce lien de connexion n’est plus valable. Demande un nouveau lien."
            : undefined
        }
      />
      <Link
        href={`/connexion/mot-de-passe?next=${encodeURIComponent(safeNextPath(next, "/accueil"))}`}
        className="mx-auto mb-4 inline-flex min-h-11 items-center px-4 text-sm font-bold text-navy underline underline-offset-4"
      >
        Me connecter avec un mot de passe
      </Link>
    </>
  );
}
