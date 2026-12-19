import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Check, ChevronDown, History, Minus, X } from "lucide-react";
import { PlanPicker } from "@/components/features/billing/PlanPicker";
import { Card } from "@/components/ui/Card";
import { userSession } from "@/lib/applications/queries";
import { paymentProvider } from "@/lib/payments";
import {
  comparisonRows,
  dayLabel,
  daysLeft,
  defaultPlan,
  getBilling,
  returnPath,
  type QuotaResult,
} from "@/lib/payments/billing";

export const metadata: Metadata = { title: "Les pass JobRadar" };

const ERRORS: Record<string, string> = {
  choix: "Choisis un pass et un opérateur.",
  numero:
    "Indique ton numéro Mobile Money ivoirien (10 chiffres, par exemple 07 08 12 34 56).",
  indisponible: "Le paiement n’est pas encore ouvert. Réessaie bientôt.",
  paiement: "Le paiement n’a pas pu démarrer. Réessaie.",
  trop: "Trop de tentatives de paiement. Attends une heure avant de réessayer.",
  attente: "Ton inscription n’a pas pu être enregistrée. Réessaie.",
};

/** Why the user lands here from a paywall (UpgradeSheet uses the same keys). */
const LIMITS: Record<string, string> = {
  lettres:
    "Tu as utilisé tes lettres gratuites du mois. Avec un pass, tu prépares autant de candidatures que tu veux.",
  messages:
    "Tu as utilisé tes messages du jour avec Radar. Avec un pass, tu continues tout de suite.",
  cv: "Ton CV refait gratuit est déjà utilisé. Avec un pass, Radar refait ton CV autant de fois que tu veux.",
  offres:
    "Tu as vu tes 10 meilleures offres de la semaine. Avec un pass, Radar te les montre toutes.",
};

const FAQ = [
  {
    q: "Comment je paie ?",
    a: "Choisis ton pass et ton opérateur (Wave, Orange Money, MTN MoMo ou Moov Money). Tu reçois une demande sur ton téléphone : tu la confirmes avec ton code secret, et ton pass s’active tout de suite.",
  },
  {
    q: "Et si le paiement échoue ?",
    a: "Rien n’est débité. Vérifie ton solde et ton réseau, puis réessaie, avec le même opérateur ou un autre. Si l’argent est parti mais que le pass ne s’active pas, écris-nous avec la référence du paiement.",
  },
  {
    q: "Je peux prolonger ?",
    a: "Oui. Si tu reprends un pass avant la fin du tien, les jours s’ajoutent à la suite : tu ne perds rien. Il n’y a jamais de prélèvement automatique.",
  },
];

export default async function SubscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{
    erreur?: string;
    limite?: string;
    depuis?: string;
    plan?: string;
    attente?: string;
  }>;
}) {
  const s = await userSession();
  if (!s) redirect("/connexion?next=/profil/abonnement");
  const params = await searchParams;
  const billing = await getBilling(s.db, s.userId);
  const back = returnPath(params.depuis, "");
  const mode = paymentProvider() ? "pay" : "waitlist";
  const { data: profile } =
    mode === "pay"
      ? await s.db
          .from("profiles")
          .select("phone")
          .eq("user_id", s.userId)
          .maybeSingle()
      : { data: null };
  const offers = billing.offers;
  const free = offers.find((o) => o.amountFcfa === 0);
  const initial =
    offers.find((o) => o.code === params.plan && o.amountFcfa > 0) ??
    defaultPlan(offers);
  const rows = comparisonRows(offers);
  const active = billing.plan !== "free" && billing.endsAt;
  const activeOffer = offers.find((o) => o.code === billing.plan);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 pt-2 pb-8">
      <header className="flex min-h-12 items-center justify-between">
        <Link
          href={back || "/profil"}
          aria-label="Fermer"
          className="grid size-11 place-items-center rounded-full text-navy hover:bg-white"
        >
          <X aria-hidden="true" size={24} />
        </Link>
        <Link
          href="/profil/abonnement/historique"
          className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 font-semibold text-navy hover:bg-white"
        >
          <History aria-hidden="true" size={18} />
          Mes paiements
        </Link>
      </header>

      {params.erreur && ERRORS[params.erreur] ? (
        <p
          role="alert"
          className="rounded-card bg-danger-50 p-4 text-[#7a1a1e]"
        >
          {ERRORS[params.erreur]}
        </p>
      ) : null}
      {params.attente === "ok" ? (
        <p
          role="status"
          className="flex items-start gap-2 rounded-card border border-mint-200 bg-mint-100 p-4 text-navy"
        >
          <Check
            aria-hidden="true"
            size={20}
            className="mt-0.5 shrink-0 text-mint-600"
          />
          <span>
            <strong>C’est noté !</strong> On te prévient dès que le paiement
            Mobile Money est ouvert.
          </span>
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
        <p className="text-sm font-bold tracking-[0.14em] text-mint-600 uppercase">
          JobRadar Premium
        </p>
        <h1 className="mt-2 font-display text-[32px] leading-[1.05] font-extrabold text-balance text-navy">
          Passe à la vitesse supérieure
        </h1>
        <p className="mt-2 text-muted">
          Candidatures illimitées, CV adapté à chaque offre, Radar sans limite.
        </p>
      </div>

      {active && billing.endsAt ? (
        <ActivePass
          name={activeOffer?.name ?? billing.planName}
          endsAt={billing.endsAt}
          durationDays={activeOffer?.durationDays ?? 30}
        />
      ) : null}

      {free ? (
        <Card className="border border-line">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-navy">
                {free.name}
              </h2>
              {free.tagline ? (
                <p className="text-sm text-muted">{free.tagline}</p>
              ) : null}
            </div>
            {billing.plan === "free" ? (
              <span className="shrink-0 rounded-full bg-navy px-3 py-1 text-sm font-bold text-white">
                Actuel
              </span>
            ) : null}
          </div>
          {billing.plan === "free" ? (
            <ul className="mt-4 flex flex-col gap-3">
              <UsageBar
                label="Lettres de motivation ce mois"
                q={billing.usage.cover_letters}
              />
              <UsageBar
                label="Messages à Radar aujourd’hui"
                q={billing.usage.agent_messages}
              />
              <UsageBar
                label="CV refaits par Radar"
                q={billing.usage.cv_generations}
              />
              <UsageBar
                label="Offres externes ajoutées ce mois"
                q={billing.usage.external_offers}
              />
              <UsageBar
                label="Avis d’entretien ce mois"
                q={billing.usage.interview_feedback}
              />
              {billing.usage.matches_viewed.limit !== null ? (
                <li className="text-sm text-muted">
                  Offres recommandées : tes {billing.usage.matches_viewed.limit}{" "}
                  meilleures chaque semaine.
                </li>
              ) : null}
            </ul>
          ) : null}
        </Card>
      ) : null}

      <PlanPicker
        offers={offers}
        initialPlan={initial?.code ?? null}
        mode={mode}
        depuis={back}
        defaultPhone={profile?.phone?.replace(/^\+225/, "") ?? ""}
      />

      {rows.length && offers.length > 1 ? (
        <section aria-labelledby="compare-title">
          <h2
            id="compare-title"
            className="mb-3 font-display text-xl font-bold text-navy"
          >
            Comparer les formules
          </h2>
          <div className="overflow-hidden rounded-card border border-line bg-white">
            <table className="w-full table-fixed text-sm">
              <thead>
                <tr className="border-b border-line bg-bg">
                  <th scope="col" className="w-[38%] p-3 text-left">
                    <span className="sr-only">Ce qui est inclus</span>
                  </th>
                  {offers.map((o) => (
                    <th
                      key={o.code}
                      scope="col"
                      className="p-2 text-center font-bold text-navy"
                    >
                      {o.name.replace(/^Pass /, "")}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.label}
                    className="border-b border-line last:border-0"
                  >
                    <th
                      scope="row"
                      className="p-3 text-left font-normal text-navy"
                    >
                      {row.label}
                    </th>
                    {row.cells.map((cell, i) => (
                      <td key={offers[i].code} className="p-2 text-center">
                        {cell === null ? (
                          <>
                            <Minus
                              aria-hidden="true"
                              size={18}
                              className="mx-auto text-muted"
                            />
                            <span className="sr-only">Non inclus</span>
                          </>
                        ) : cell === "oui" ? (
                          <>
                            <Check
                              aria-hidden="true"
                              size={20}
                              strokeWidth={2.6}
                              className="mx-auto text-mint-600"
                            />
                            <span className="sr-only">Inclus</span>
                          </>
                        ) : (
                          <span className="font-semibold text-navy">
                            {cell}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <section aria-labelledby="faq-title" className="flex flex-col gap-2">
        <h2 id="faq-title" className="font-display text-xl font-bold text-navy">
          Questions fréquentes
        </h2>
        {FAQ.map((item) => (
          <details
            key={item.q}
            className="group rounded-card border border-line bg-white px-4"
          >
            <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 font-semibold text-navy">
              {item.q}
              <ChevronDown
                aria-hidden="true"
                size={20}
                className="shrink-0 transition-transform duration-150 group-open:rotate-180"
              />
            </summary>
            <p className="pb-4 text-muted">{item.a}</p>
          </details>
        ))}
      </section>
    </div>
  );
}

function ActivePass({
  name,
  endsAt,
  durationDays,
}: {
  name: string;
  endsAt: string;
  durationDays: number;
}) {
  const left = daysLeft(new Date(endsAt));
  const ratio = Math.min(1, left / Math.max(1, durationDays));
  return (
    <Card className="flex items-center gap-4 border-2 border-mint">
      <div
        role="img"
        aria-label={`${left} jour${left > 1 ? "s" : ""} restant${left > 1 ? "s" : ""}`}
        className="grid size-20 shrink-0 place-items-center rounded-full"
        style={{
          background: `conic-gradient(#27D9A0 ${ratio * 360}deg, #DFE6EE 0)`,
        }}
      >
        <span className="grid size-16 place-items-center rounded-full bg-white text-center leading-none">
          <span className="font-display text-2xl font-extrabold text-navy">
            {left}
            <span className="block text-xs font-semibold text-muted">
              jour{left > 1 ? "s" : ""}
            </span>
          </span>
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-navy">
          <strong>Ton {name} est actif</strong> jusqu’au{" "}
          {dayLabel(new Date(endsAt))}.
        </p>
        <a
          href="#choisir"
          className="mt-1 inline-flex min-h-11 items-center font-semibold text-blue"
        >
          Prolonger
        </a>
      </div>
    </Card>
  );
}

function UsageBar({ label, q }: { label: string; q: QuotaResult }) {
  if (q.limit === null) return null;
  const used = Math.min(q.used, q.limit);
  const full = used >= q.limit;
  return (
    <li>
      <div className="flex justify-between gap-3 text-sm">
        <span className="text-navy">{label}</span>
        <span
          className={`font-semibold tabular-nums ${full ? "text-danger" : "text-navy"}`}
        >
          {used} / {q.limit}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={q.limit}
        aria-valuenow={used}
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-line"
      >
        <div
          className={`h-full origin-left rounded-full ${full ? "bg-danger" : "bg-mint"}`}
          style={{ transform: `scaleX(${q.limit ? used / q.limit : 0})` }}
        />
      </div>
    </li>
  );
}
