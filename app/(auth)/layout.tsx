import type { ReactNode } from "react";

/** Focused layout for sign-up and sign-in (maquette 2): no site header. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-bg">
      <main className="mx-auto flex min-h-dvh w-full max-w-md animate-page-in flex-col">
        {children}
      </main>
    </div>
  );
}
