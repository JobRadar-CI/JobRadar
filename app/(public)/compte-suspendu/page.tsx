import type { Metadata } from "next";
import Link from "next/link";
import { SignOutButton } from "@/components/features/auth/SignOutButton";
import { PageIntro } from "@/components/features/help/PageIntro";

export const metadata: Metadata = {
  title: "Compte suspendu",
  robots: { index: false, follow: false },
};

/** M10 · Where a suspended account lands instead of its space. */
export default function SuspendedPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6 px-4 pt-10 pb-16">
      <PageIntro title="Ton compte est suspendu">
        L’équipe JobRadar a suspendu ce compte, par exemple après un
        signalement. Tes données sont conservées.
      </PageIntro>
      <p className="text-base text-navy">
        Tu penses que c’est une erreur ?{" "}
        <Link
          href="/contact?sujet=compte"
          className="font-semibold text-blue underline"
        >
          Écris-nous
        </Link>{" "}
        : on te répond rapidement.
      </p>
      <SignOutButton />
    </div>
  );
}
