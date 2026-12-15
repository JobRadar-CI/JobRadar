import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Users } from "lucide-react";
import { AuthForm } from "@/components/features/auth/AuthForm";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { AcceptInvitationForm } from "@/components/features/recruiters/AcceptInvitationForm";
import { getAccount, getRecruiterSpace } from "@/lib/recruiters/queries";

export const metadata: Metadata = {
  title: "Invitation recruteur",
  robots: { index: false, follow: false },
};

/** M4 · A colleague joins a company from the link the owner sent. */
export default async function InvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!/^[0-9a-f]{48}$/.test(token)) notFound();
  const here = `/recruteurs/invitation/${token}`;
  const account = await getAccount();
  if (!account) {
    return (
      <>
        <ScreenHeader title="Invitation" backHref="/recruteurs" />
        <p className="px-4 pt-5 text-muted">
          Tu as été invité(e) dans l’espace recruteur d’une entreprise. Crée ton
          compte avec l’adresse e-mail qui a reçu l’invitation.
        </p>
        <AuthForm
          mode="signup"
          audience="recruiter"
          phoneEnabled={false}
          next={here}
        />
      </>
    );
  }
  if (await getRecruiterSpace()) redirect("/recrutement");
  return (
    <>
      <ScreenHeader title="Invitation" backHref="/recruteurs" />
      <div className="flex flex-1 flex-col gap-5 px-4 pt-6 pb-8">
        <Users aria-hidden="true" className="size-10 text-mint-600" />
        <div>
          <h2 className="font-display text-[26px] leading-tight font-extrabold text-navy">
            Rejoins ton équipe
          </h2>
          <p className="mt-1 text-muted">
            Tu vas rejoindre l’espace recruteur de l’entreprise qui t’a
            invité(e). Ce compte deviendra un compte recruteur.
          </p>
        </div>
        <div className="mt-auto">
          <AcceptInvitationForm token={token} />
        </div>
      </div>
    </>
  );
}
