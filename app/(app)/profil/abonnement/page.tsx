import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, Clock, X, XCircle } from "lucide-react";
import { PlanPicker } from "@/components/features/billing/PlanPicker";
import { Card } from "@/components/ui/Card";
import { userSession } from "@/lib/applications/queries";
import { paymentProvider } from "@/lib/payments";
import { dayLabel, getBilling } from "@/lib/payments/billing";

export const metadata: Metadata = { title: "Offres payantes" };

const ERRORS: Record<string, string> = {
  choix: "Choisis un pass et un opérateur.",
  indisponible: "Le paiement n’est pas encore ouvert. Réessaie bientôt.",
  paiement: "Le paiement n’a pas pu démarrer. Réessaie.",
  trop: "Trop de tentatives de paiement. Attends une heure avant de réessayer.",
};

const LIMITS: Record<string, string> = {
  lettres:
    "Tu as utilisé tes lettres gratuites du mois. Avec un pass, tu prépares autant de candidatures que tu veux.",
  messages:
    "Tu as utilisé tes messages du jour avec Radar. Avec un pass, tu continues tout de suite.",
};

export default async function SubscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{
    paiement?: string;
    erreur?: string;
    limite?: string;
  }>;
}) {
  const s = await userSession();
  if (!s) redirect("/connexion?next=/profil/abonnement");
  const params = await searchParams;
  const billing = await getBilling(s.db, s.userId);

  let payment: { status: string; plan: string } | null = null;
  if (params.paiement && /^JR[0-9A-F]{20}$/.test(params.paiement)) {
    // RLS: only the user's own payment is visible.
    const { data } = await s.db
      .from("payments")
      .select("status, plan")
      .eq("provider_ref", params.paiement)
      .maybeSingle();
    payment = data;
  }
  const available = paymentProvider() !== null;
  const endsLabel = billing.endsAt ? dayLabel(new Date(billing.endsAt)) : null;

  return (
    <div className="flex flex-col gap-5 px-4 pt-2 pb-8">
      <header className="flex min-h-12 items-center">
        <Link
          href="/profil"
          aria-label="Fermer"
          className="grid size-11 place-items-center rounded-full text-navy hover:bg-white"
        >
          <X aria-hidden="true" size={24} />
        </Link>
      </header>

      {payment?.status === "paid" ? (
        <Card
          role="status"
          className="flex items-start gap-3 border border-mint-200 bg-mint-100"
        >
          <CheckCircle2
            aria-hidden="true"
            size={24}
            className="mt-0.5 shrink-0 text-mint-700"
          />
          <p className="text-navy">
            <strong>Paiement reçu, merci !</strong> Tu profites de tout JobRadar
            sans limite
            {endsLabel ? ` jusqu’au ${endsLabel}` : ""}.
          </p>
        </Card>
      ) : payment?.status === "failed" ? (
        <Card
          role="alert"
          className="flex items-start gap-3 border border-danger/40 bg-danger-50"
        >
          <XCircle
            aria-hidden="true"
            size={24}
            className="mt-0.5 shrink-0 text-danger"
          />
          <p className="text-navy">
            <strong>Paiement refusé.</strong> Rien n’a été débité. Tu peux
            réessayer avec un autre opérateur.
          </p>
        </Card>
      ) : payment?.status === "pending" ? (
        <Card
          role="status"
          className="flex items-start gap-3 border border-line"
        >
          <Clock
            aria-hidden="true"
            size={24}
            className="mt-0.5 shrink-0 text-[#9a5b00]"
          />
          <p className="text-navy">
            <strong>Paiement en cours de vérification.</strong> Ça prend en
            général moins d’une minute.{" "}
            <Link
              href={`?paiement=${params.paiement}`}
              className="font-semibold text-blue underline"
            >
              Actualiser
            </Link>
          </p>
        </Card>
      ) : null}

      {params.erreur && ERRORS[params.erreur] ? (
        <p
          role="alert"
          className="rounded-card bg-danger-50 p-4 text-[#7a1a1e]"
        >
          {ERRORS[params.erreur]}
        </p>
      ) : null}
      {params.limite && LIMITS[params.limite] ? (
        <p
          role="status"
          className="rounded-card border border-mint-200 bg-mint-100 p-4 text-navy"
        >
          {LIMITS[params.limite]}
        </p>
      ) : null}

      <div className="text-center">
        <p className="text-sm font-bold tracking-[0.14em] text-mint-700 uppercase">
          JobRadar Premium
        </p>
        <h1 className="mt-2 font-display text-[32px] leading-[1.05] font-extrabold text-navy">
          Passe à la vitesse supérieure
        </h1>
        <p className="mt-2 text-muted">
          Candidatures illimitées, CV adapté à chaque offre, Radar sans limite.
        </p>
      </div>

      {billing.plan !== "free" && endsLabel ? (
        <Card className="border-2 border-mint bg-white">
          <p className="text-navy">
            <strong>Ton pass est actif</strong> jusqu’au {endsLabel}. Si tu
            reprends un pass maintenant, il s’ajoute à la suite.
          </p>
        </Card>
      ) : (
        <Card className="border border-line bg-white">
          <h2 className="font-bold text-navy">Ce mois-ci, en gratuit</h2>
          <ul className="mt-2 flex flex-col gap-1 text-muted">
            <UsageLine
              label="Lettres de motivation ce mois"
              q={billing.usage.cover_letters}
            />
            <UsageLine
              label="Messages à Radar aujourd’hui"
              q={billing.usage.agent_messages}
            />
          </ul>
        </Card>
      )}

      {available ? (
        <PlanPicker offers={billing.offers} current={billing.plan} />
      ) : (
        <p className="rounded-card border border-line bg-white p-4 text-center text-navy">
          Le paiement par Mobile Money arrive très bientôt.
        </p>
      )}
    </div>
  );
}

function UsageLine({
  label,
  q,
}: {
  label: string;
  q: { used: number; limit: number | null };
}) {
  return (
    <li className="flex justify-between gap-3">
      <span>{label}</span>
      <span className="font-semibold text-navy tabular-nums">
        {q.used}
        {q.limit !== null ? ` / ${q.limit}` : ""}
      </span>
    </li>
  );
}
