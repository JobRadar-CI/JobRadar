import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FlaskConical, Smartphone } from "lucide-react";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { Countdown } from "@/components/features/billing/Countdown";
import { RadarPulse } from "@/components/features/billing/RadarPulse";
import { Card } from "@/components/ui/Card";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { userSession } from "@/lib/applications/queries";
import { paymentProvider } from "@/lib/payments";
import { demoPayAction } from "@/lib/payments/actions";
import { fcfa, maskPhone, returnPath } from "@/lib/payments/billing";
import { OPERATORS } from "@/lib/payments/types";

export const metadata: Metadata = { title: "Paiement en attente" };

/**
 * "Valide le paiement sur ton téléphone" (M1). With the demo provider, this screen also
 * stands in for the operator: a test card lets the user accept or refuse.
 * Never reachable in production (lib/payments/index.ts).
 */
export default async function PaymentWaitingPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; depuis?: string }>;
}) {
  if (paymentProvider()?.name !== "demo") notFound();
  const s = await userSession();
  if (!s) redirect("/connexion?next=/profil/abonnement");
  const { ref, depuis } = await searchParams;
  if (!ref || !/^JR[0-9A-F]{20}$/.test(ref)) notFound();
  const back = returnPath(depuis, "");
  const depuisQuery = back ? `&depuis=${encodeURIComponent(back)}` : "";

  const [{ data: payment }, { data: profile }] = await Promise.all([
    s.db
      .from("payments")
      .select(
        "provider_ref, amount_fcfa, operator, status, provider, plan, created_at, plans(name)",
      )
      .eq("provider_ref", ref)
      .maybeSingle(),
    s.db.from("profiles").select("phone").eq("user_id", s.userId).maybeSingle(),
  ]);
  if (!payment || payment.provider !== "demo") notFound();
  if (payment.status !== "pending")
    redirect(`/profil/abonnement/resultat?ref=${ref}${depuisQuery}`);
  const operator =
    OPERATORS.find((o) => o.id === payment.operator)?.label ?? "Mobile Money";
  const planName = (payment.plans as { name: string } | null)?.name ?? "Pass";
  const phone = maskPhone(profile?.phone);

  return (
    <>
      <ScreenHeader
        title=""
        backHref={`/profil/abonnement?plan=${payment.plan}${depuisQuery}`}
      />
      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 px-4 pt-6 pb-8 text-center">
        <RadarPulse />
        <div>
          <h1 className="font-display text-[26px] leading-tight font-extrabold text-navy">
            Valide le paiement sur ton téléphone
          </h1>
          <p className="mt-2 text-muted">
            {operator} t’envoie une demande de{" "}
            <strong className="text-navy">
              {fcfa(payment.amount_fcfa)} FCFA
            </strong>{" "}
            pour le {planName}
            {phone ? (
              <>
                {" "}
                au <span className="whitespace-nowrap">{phone}</span>
              </>
            ) : null}
            . Ouvre-la et confirme avec ton code secret.
          </p>
        </div>
        <p className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-navy">
          <Smartphone aria-hidden="true" size={18} />
          <Countdown startedAt={payment.created_at} />
        </p>

        <Card className="flex w-full flex-col gap-3 border border-warn bg-warn-50 text-left">
          <p className="flex items-start gap-2 text-navy">
            <FlaskConical
              aria-hidden="true"
              size={22}
              className="mt-0.5 shrink-0 text-[#9a5b00]"
            />
            <span>
              <strong>Paiement de test.</strong> Aucun argent n’est débité. Ici,
              c’est toi qui joues le rôle de {operator}.
            </span>
          </p>
          <form action={demoPayAction}>
            <input type="hidden" name="ref" value={payment.provider_ref} />
            <input type="hidden" name="outcome" value="paid" />
            <input type="hidden" name="depuis" value={back} />
            <SubmitButton pendingLabel="Validation…" className="w-full">
              Valider sur mon téléphone (test)
            </SubmitButton>
          </form>
          <form action={demoPayAction}>
            <input type="hidden" name="ref" value={payment.provider_ref} />
            <input type="hidden" name="outcome" value="refused" />
            <input type="hidden" name="depuis" value={back} />
            <SubmitButton
              variant="secondary"
              pendingLabel="Annulation…"
              className="w-full"
            >
              Refuser (test)
            </SubmitButton>
          </form>
        </Card>

        <div className="flex w-full flex-col gap-1">
          <Link
            href={`/profil/abonnement/resultat?ref=${ref}${depuisQuery}`}
            className="inline-flex min-h-11 items-center justify-center font-semibold text-blue"
          >
            Je n’ai rien reçu
          </Link>
          <Link
            href={`/profil/abonnement?plan=${payment.plan}${depuisQuery}#choisir`}
            className="inline-flex min-h-11 items-center justify-center font-semibold text-navy"
          >
            Changer d’opérateur
          </Link>
          <p className="text-sm text-muted">Référence {payment.provider_ref}</p>
        </div>
      </div>
    </>
  );
}
