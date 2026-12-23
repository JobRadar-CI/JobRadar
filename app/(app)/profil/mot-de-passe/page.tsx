import type { Metadata } from "next";
import { PasswordForm } from "@/components/features/auth/PasswordForm";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";

export const metadata: Metadata = { title: "Mot de passe" };

export default function PasswordPage() {
  return (
    <>
      <ScreenHeader title="Mot de passe" backHref="/profil" />
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pt-5 pb-8">
        <p className="text-muted">
          Choisis un mot de passe pour te connecter sans attendre d’e-mail. Le
          lien par e-mail continue de marcher.
        </p>
        <PasswordForm />
      </div>
    </>
  );
}
