import type { Metadata } from "next";
import Link from "next/link";
import { SignOutButton } from "@/components/features/auth/SignOutButton";
import { DeleteAccount } from "@/components/features/profile/ProfileForms";
import { AccountForm } from "@/components/features/recruiters/AccountForm";
import { Card } from "@/components/ui/Card";
import { requireRecruiter } from "@/lib/recruiters/queries";

export const metadata: Metadata = { title: "Compte" };

/** M4 · The recruiter's own account. */
export default async function RecruiterAccountPage() {
  const space = await requireRecruiter();
  const { data } = await space.db.auth.getUser();
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="font-display text-[26px] font-extrabold text-navy">
        Compte
      </h1>
      <Card className="flex flex-col gap-4 p-5">
        {data.user?.email ? (
          <p className="text-muted">
            Connecté avec{" "}
            <strong className="break-all text-navy">{data.user.email}</strong>
          </p>
        ) : null}
        <AccountForm
          fullName={space.fullName ?? ""}
          phone={space.phone ? space.phone.slice(4) : ""}
        />
      </Card>
      <Card className="flex flex-col gap-3 p-5">
        <h2 className="font-display text-lg font-bold text-navy">
          Informations
        </h2>
        <p className="text-muted">
          Ce compte est un compte recruteur : il ne sert pas à chercher un
          emploi. Pour postuler, utilise un autre compte.
        </p>
        <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link
            href="/confidentialite"
            className="min-h-11 content-center underline underline-offset-4"
          >
            Confidentialité
          </Link>
          <Link
            href="/cgu"
            className="min-h-11 content-center underline underline-offset-4"
          >
            Conditions d’utilisation
          </Link>
        </nav>
      </Card>
      <div className="flex flex-col items-start gap-3">
        <SignOutButton />
        <DeleteAccount />
      </div>
    </div>
  );
}
