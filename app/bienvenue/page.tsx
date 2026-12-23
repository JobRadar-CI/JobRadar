import type { Metadata } from "next";
import { CircleCheck } from "lucide-react";
import { AutoContinue } from "@/components/features/auth/AutoContinue";
import { ButtonLink } from "@/components/ui/Button";
import { Wordmark } from "@/components/ui/Logo";
import { safeNextPath } from "@/lib/validation/auth";

export const metadata: Metadata = {
  title: "Compte confirmé",
  robots: { index: false },
};

/** Thank-you page shown when the confirmation link of a new account is opened. */
export default async function WelcomePage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const next = safeNextPath((await searchParams).next);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md animate-page-in flex-col items-center justify-center gap-4 px-6 text-center">
      <Wordmark size={34} />
      <CircleCheck aria-hidden="true" size={72} className="text-mint-600" />
      <h1 className="font-display text-[28px] leading-tight font-extrabold text-navy">
        Merci, ton compte est confirmé !
      </h1>
      <p className="text-muted">
        Bienvenue sur JobRadar. On t’emmène dans ton espace.
      </p>
      <ButtonLink href={next}>Aller à mon espace</ButtonLink>
      <AutoContinue href={next} />
    </main>
  );
}
