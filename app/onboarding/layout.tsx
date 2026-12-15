import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAccount } from "@/lib/recruiters/queries";

/** Focused onboarding layout (maquettes 3 to 6): no tab bar, one action per screen. */
export default async function OnboardingLayout({
  children,
}: {
  children: ReactNode;
}) {
  // One account = one role (M4): recruiters do not upload a CV.
  const account = await getAccount();
  if (account?.role === "recruiter") redirect("/recrutement");
  return (
    <div className="min-h-dvh bg-bg">
      <main className="mx-auto flex min-h-dvh w-full max-w-md animate-page-in flex-col">
        {children}
      </main>
    </div>
  );
}
