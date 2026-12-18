import type { Metadata } from "next";
import { AuthForm } from "@/components/features/auth/AuthForm";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { SignupsClosed } from "@/components/features/auth/SignupsClosed";
import { isFlagOn } from "@/lib/flags";
import { isPhoneAuthEnabled } from "@/lib/supabase/env";
import { safeNextPath } from "@/lib/validation/auth";

export const metadata: Metadata = { title: "Créer mon compte" };

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const open = await isFlagOn("signups_open");
  return (
    <>
      <ScreenHeader title="Créer mon compte" backHref="/" />
      {open ? (
        <AuthForm
          mode="signup"
          phoneEnabled={isPhoneAuthEnabled()}
          next={safeNextPath(next, "/onboarding/cv")}
        />
      ) : (
        <SignupsClosed />
      )}
    </>
  );
}
