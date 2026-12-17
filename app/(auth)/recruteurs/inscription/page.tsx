import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Building2 } from "lucide-react";
import { AuthForm } from "@/components/features/auth/AuthForm";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { SignupsClosed } from "@/components/features/auth/SignupsClosed";
import { isFlagOn } from "@/lib/flags";
import { CompanyRegistrationForm } from "@/components/features/recruiters/CompanyRegistrationForm";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { getAccount, getRecruiterSpace } from "@/lib/recruiters/queries";
import { isPhoneAuthEnabled } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Créer mon espace recruteur" };

const HERE = "/recruteurs/inscription";

/** M4 · Recruiter sign-up: sign-in link first, then the company form. */
export default async function RecruiterSignUpPage() {
  const account = await getAccount();
  if (!account) {
    return (
      <>
        <ScreenHeader title="Espace recruteur" backHref="/recruteurs" />
        {(await isFlagOn("recruiters_open")) ? (
          <AuthForm
            mode="signup"
            audience="recruiter"
            phoneEnabled={isPhoneAuthEnabled()}
            next={HERE}
          />
        ) : (
          <SignupsClosed />
        )}
      </>
    );
  }
  if (await getRecruiterSpace()) redirect("/recrutement");

  const [{ count: cvs }, { count: apps }] = await Promise.all([
    account.db
      .from("cv_documents")
      .select("id", { count: "exact", head: true }),
    account.db
      .from("applications")
      .select("id", { count: "exact", head: true }),
  ]);
  const blocked =
    account.isDemo ||
    account.role === "admin" ||
    (account.role === "candidate" && ((cvs ?? 0) > 0 || (apps ?? 0) > 0));

  return (
    <>
      <ScreenHeader title="Ton entreprise" backHref="/recruteurs" />
      <div className="flex flex-1 flex-col gap-5 px-4 pt-5 pb-8">
        {blocked ? (
          <Card className="flex flex-col gap-3 p-5" role="status">
            <Building2 aria-hidden="true" className="size-8 text-muted" />
            <h2 className="font-display text-xl font-extrabold text-navy">
              Ce compte est un compte candidat
            </h2>
            <p className="text-muted">
              {account.isDemo
                ? "Le compte de démonstration ne peut pas créer d’entreprise."
                : account.role === "admin"
                  ? "Un compte administrateur ne peut pas devenir recruteur."
                  : "Un compte sert à un seul usage. Pour recruter, déconnecte-toi et crée un compte avec ton adresse e-mail professionnelle."}
            </p>
            <ButtonLink href="/accueil" variant="secondary">
              Retour à mon espace
            </ButtonLink>
          </Card>
        ) : (
          <>
            <div>
              <h2 className="font-display text-[26px] leading-tight font-extrabold text-navy">
                Présente ton entreprise
              </h2>
              <p className="mt-1 text-muted">
                Notre équipe la vérifie avant la publication de tes offres. Tu
                pourras compléter sa page ensuite.
              </p>
            </div>
            <CompanyRegistrationForm
              defaultName={account.fullName ?? ""}
              defaultPhone={account.phone ?? ""}
            />
          </>
        )}
      </div>
    </>
  );
}
