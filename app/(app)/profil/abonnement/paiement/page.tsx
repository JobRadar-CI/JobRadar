import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { FlaskConical } from "lucide-react";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { Card } from "@/components/ui/Card";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { userSession } from "@/lib/applications/queries";
import { paymentProvider } from "@/lib/payments";
import { demoPayAction } from "@/lib/payments/actions";
import { OPERATORS } from "@/lib/payments/types";

export const metadata: Metadata = { title: "Paiement de test" };

const fcfa = (n: number) => n.toLocaleString("fr-FR").replace(/\s/g, " ");

/**
 * Test checkout of the demo provider: stands in for the Mobile Money operator's screen.
 * Never available in production (lib/payments/index.ts).
 */
export default async function DemoCheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  if (paymentProvider()?.name !== "demo") notFound();
  const s = await userSession();
  if (!s) redirect("/connexion?next=/profil/abonnement");
  const { ref } = await searchParams;
  if (!ref || !/^JR[0-9A-F]{20}$/.test(ref)) notFound();
  const { data: payment } = await s.db
    .from("payments")
    .select(
      "provider_ref, amount_fcfa, operator, status, provider, plans(name)",
    )
    .eq("provider_ref", ref)
    .maybeSingle();
  if (!payment || payment.provider !== "demo") notFound();
  if (payment.status !== "pending")
    redirect(`/profil/abonnement?paiement=${ref}`);
  const operator =
    OPERATORS.find((o) => o.id === payment.operator)?.label ?? "Mobile Money";
  const planName = (payment.plans as { name: string } | null)?.name ?? "Pass";

  return (
    <>
      <ScreenHeader
        title={`Paiement ${operator}`}
        backHref="/profil/abonnement"
      />
      <div className="flex flex-col gap-4 px-4 pt-5">
        <Card className="flex items-start gap-3 border border-warn bg-warn-50">
          <FlaskConical
            aria-hidden="true"
            size={24}
            className="mt-0.5 shrink-0 text-[#9a5b00]"
          />
          <p className="text-navy">
            <strong>Paiement de test.</strong> Aucun argent n’est débité. Ici,
            tu joues le rôle de {operator} pour vérifier que le pass s’active
            bien.
          </p>
        </Card>
        <Card className="text-center">
          <p className="text-muted">{planName}</p>
          <p className="font-display text-4xl font-extrabold text-navy tabular-nums">
            {fcfa(payment.amount_fcfa)} <span className="text-lg">FCFA</span>
          </p>
          <p className="mt-1 text-sm text-muted">
            Référence {payment.provider_ref}
          </p>
        </Card>
        <form action={demoPayAction} className="flex flex-col gap-3">
          <input type="hidden" name="ref" value={payment.provider_ref} />
          <input type="hidden" name="outcome" value="paid" />
          <SubmitButton pendingLabel="Validation…" className="w-full">
            Valider le paiement (test)
          </SubmitButton>
        </form>
        <form action={demoPayAction}>
          <input type="hidden" name="ref" value={payment.provider_ref} />
          <input type="hidden" name="outcome" value="refused" />
          <SubmitButton
            variant="secondary"
            pendingLabel="Annulation…"
            className="w-full"
          >
            Refuser le paiement
          </SubmitButton>
        </form>
      </div>
    </>
  );
}
