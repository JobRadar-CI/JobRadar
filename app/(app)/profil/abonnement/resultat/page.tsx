import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Check, CircleCheck, Clock, CircleX } from "lucide-react";
import { AutoRefresh } from "@/components/features/billing/AutoRefresh";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { userSession } from "@/lib/applications/queries";
import { dayLabel, fcfa, getBilling, returnPath } from "@/lib/payments/billing";

export const metadata: Metadata = { title: "Résultat du paiement" };

/** Success, refusal or "en vérification" after a Mobile Money payment (M1). */
export default async function PaymentResultPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; depuis?: string }>;
}) {
  const s = await userSession();
  if (!s) redirect("/connexion?next=/profil/abonnement");
  const { ref, depuis } = await searchParams;
  if (!ref || !/^JR[0-9A-F]{20}$/.test(ref)) notFound();
  const back = returnPath(depuis, "");
  const depuisQuery = back ? `&depuis=${encodeURIComponent(back)}` : "";

  // RLS: only the user's own payment is visible.
  const { data: payment } = await s.db
    .from("payments")
    .select("status, plan, amount_fcfa, receipt_number")
    .eq("provider_ref", ref)
    .maybeSingle();
  if (!payment) notFound();
  const billing = await getBilling(s.db, s.userId);
  const offer = billing.offers.find((o) => o.code === payment.plan);
  const retry = `/profil/abonnement?plan=${payment.plan}${depuisQuery}#choisir`;

  if (payment.status === "paid") {
    const endsLabel = billing.endsAt
      ? dayLabel(new Date(billing.endsAt))
      : null;
    return (
      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 px-4 pt-10 pb-8 text-center">
        <span className="grid size-24 animate-rise place-items-center rounded-full bg-mint-100 text-mint-600">
          <CircleCheck aria-hidden="true" size={56} strokeWidth={2.2} />
        </span>
        <div role="status">
          <h1 className="font-display text-[28px] leading-tight font-extrabold text-navy">
            C’est payé, merci !
          </h1>
          <p className="mt-2 text-muted">
            Ton {offer?.name ?? "pass"} est actif
            {endsLabel ? (
              <>
                {" "}
                jusqu’au <strong className="text-navy">{endsLabel}</strong>
              </>
            ) : null}
            . {fcfa(payment.amount_fcfa)} FCFA, rien d’autre ne sera prélevé.
          </p>
        </div>
        {offer?.features.length ? (
          <Card className="w-full text-left">
            <h2 className="font-bold text-navy">Ce que tu débloques</h2>
            <ul className="mt-3 flex flex-col gap-2 text-navy">
              {offer.features.map((f, i) => (
                <li
                  key={f.label}
                  className="flex animate-rise items-start gap-2"
                  style={{ animationDelay: `${120 + i * 60}ms` }}
                >
                  <Check
                    aria-hidden="true"
                    size={18}
                    className="mt-0.5 shrink-0 text-mint-600"
                  />
                  <span>
                    {f.label}
                    {f.value !== "oui" ? (
                      <span className="text-muted"> : {f.value}</span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}
        <ButtonLink href={back || "/accueil"} className="w-full">
          Continuer
        </ButtonLink>
        <Link
          href="/profil/abonnement/historique"
          className="inline-flex min-h-11 items-center font-semibold text-blue"
        >
          Voir mon reçu
        </Link>
      </div>
    );
  }

  if (payment.status === "failed") {
    return (
      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 px-4 pt-10 pb-8 text-center">
        <span className="grid size-24 place-items-center rounded-full bg-danger-50 text-danger">
          <CircleX aria-hidden="true" size={56} strokeWidth={2.2} />
        </span>
        <div role="alert">
          <h1 className="font-display text-[28px] leading-tight font-extrabold text-navy">
            Le paiement n’a pas abouti
          </h1>
          <p className="mt-2 text-muted">
            Il a été refusé ou annulé sur le téléphone. Rien n’a été débité. Tu
            peux réessayer, avec le même opérateur ou un autre.
          </p>
        </div>
        <ButtonLink href={retry} className="w-full">
          Réessayer
        </ButtonLink>
        <Link
          href={back || "/profil"}
          className="inline-flex min-h-11 items-center font-semibold text-navy"
        >
          Plus tard
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 px-4 pt-10 pb-8 text-center">
      <AutoRefresh />
      <span className="grid size-24 place-items-center rounded-full bg-warn-50 text-[#9a5b00]">
        <Clock aria-hidden="true" size={52} strokeWidth={2.2} />
      </span>
      <div role="status">
        <h1 className="font-display text-[28px] leading-tight font-extrabold text-navy">
          Paiement en vérification
        </h1>
        <p className="mt-2 text-muted">
          On attend la confirmation de l’opérateur. Ça prend en général moins
          d’une minute : cette page se met à jour toute seule.
        </p>
      </div>
      <Card className="w-full text-left text-navy">
        <h2 className="font-bold">Tu n’as rien reçu sur ton téléphone ?</h2>
        <ul className="mt-2 list-disc pl-5 text-muted">
          <li>Vérifie que ton téléphone capte bien le réseau.</li>
          <li>Vérifie que ton solde couvre le montant.</li>
          <li>
            La demande expire au bout de 5 minutes : tu pourras réessayer.
          </li>
        </ul>
      </Card>
      <ButtonLink
        href={`/profil/abonnement/resultat?ref=${ref}${depuisQuery}`}
        variant="secondary"
        className="w-full"
      >
        Actualiser
      </ButtonLink>
      <Link
        href={retry}
        className="inline-flex min-h-11 items-center font-semibold text-navy"
      >
        Changer d’opérateur
      </Link>
    </div>
  );
}
