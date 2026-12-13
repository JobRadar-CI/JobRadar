import type { ReactNode } from "react";

/** Focused onboarding layout (maquettes 3 to 6): no tab bar, one action per screen. */
export default function OnboardingLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-bg">
      <main className="mx-auto flex min-h-dvh w-full max-w-md animate-page-in flex-col">
        {children}
      </main>
    </div>
  );
}
