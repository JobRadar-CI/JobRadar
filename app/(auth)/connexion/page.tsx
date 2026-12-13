import type { Metadata } from "next";
import { AuthForm } from "@/components/features/auth/AuthForm";
import { DemoButton } from "@/components/features/demo/DemoButton";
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
            : erreur === "demo"
              ? "La démo n’est pas disponible pour le moment. Réessaie plus tard."
              : undefined
        }
      />
      <DemoButton className="mx-auto w-full max-w-md px-4 pb-8" />
    </>
  );
}
