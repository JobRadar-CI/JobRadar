import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { TotpForm } from "@/components/features/admin/TotpForm";
import { staffSession } from "@/lib/admin/guard";

export const metadata: Metadata = {
  title: "Vérification",
  robots: { index: false, follow: false },
};

/** M10 · Two-step verification (TOTP) before any back-office page. */
export default async function AdminVerificationPage() {
  const s = await staffSession();
  if (s.aal2) redirect("/admin");
  const { data } = await s.db.auth.mfa.listFactors();
  const factor = data?.totp?.find((f) => f.status === "verified") ?? null;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4 py-10">
      <div className="flex items-center gap-3">
        <span className="grid size-12 place-items-center rounded-2xl bg-navy text-mint">
          <ShieldCheck aria-hidden="true" size={26} />
        </span>
        <h1 className="font-display text-2xl font-extrabold text-navy">
          Double vérification
        </h1>
      </div>
      <TotpForm factorId={factor?.id ?? null} />
    </main>
  );
}
