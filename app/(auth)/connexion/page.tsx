import type { Metadata } from "next";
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
    </>
  );
}
