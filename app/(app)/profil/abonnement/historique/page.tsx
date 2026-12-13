import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Download } from "lucide-react";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { userSession } from "@/lib/applications/queries";
import { fcfa } from "@/lib/payments/billing";
import { receiptNumber } from "@/lib/payments/receipt";
import { OPERATORS } from "@/lib/payments/types";

export const metadata: Metadata = { title: "Mes paiements" };

const STATUS: Record<
  string,
  { label: string; tone: "mint" | "danger" | "warn" }
> = {
  paid: { label: "Payé", tone: "mint" },
  failed: { label: "Échoué", tone: "danger" },
  pending: { label: "En attente", tone: "warn" },
};

/** Payment history with downloadable receipts (M1). */
export default async function PaymentHistoryPage() {
  const s = await userSession();
  if (!s) redirect("/connexion?next=/profil/abonnement/historique");
  const { data: payments } = await s.db
    .from("payments")
    .select(
      "provider_ref, amount_fcfa, operator, status, created_at, paid_at, receipt_number, plans(name)",
    )
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <>
      <ScreenHeader title="Mes paiements" backHref="/profil/abonnement" />
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-4 pt-4 pb-8">
        {payments?.length ? (
          <ul className="flex flex-col gap-3">
            {payments.map((p) => {
              const status = STATUS[p.status] ?? STATUS.pending;
              const when = new Date(
                p.paid_at ?? p.created_at,
              ).toLocaleDateString("fr-FR", {
                day: "numeric",
                month: "long",
                year: "numeric",
                timeZone: "Africa/Abidjan",
              });
              return (
                <li
                  key={p.provider_ref}
                  className="rounded-card border border-line bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-navy">
                        {(p.plans as { name: string } | null)?.name ?? "Pass"}
                      </p>
                      <p className="text-sm text-muted">
                        {when} ·{" "}
                        {OPERATORS.find((o) => o.id === p.operator)?.label ??
                          "Mobile Money"}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-display text-lg font-extrabold text-navy tabular-nums">
                        {fcfa(p.amount_fcfa)}{" "}
                        <span className="text-sm">FCFA</span>
                      </p>
                      <Chip tone={status.tone}>{status.label}</Chip>
                    </div>
                  </div>
                  {p.status === "paid" && p.receipt_number ? (
                    <a
                      href={`/api/payments/receipt?ref=${p.provider_ref}`}
                      className="mt-3 inline-flex min-h-11 items-center gap-2 font-semibold text-blue"
                    >
                      <Download aria-hidden="true" size={18} />
                      Télécharger le reçu {receiptNumber(p.receipt_number)}
                    </a>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            title="Aucun paiement pour l’instant"
            action={
              <ButtonLink href="/profil/abonnement">Voir les pass</ButtonLink>
            }
          >
            Quand tu prendras un pass, tu retrouveras ici chaque paiement et son
            reçu.
          </EmptyState>
        )}
      </div>
    </>
  );
}
