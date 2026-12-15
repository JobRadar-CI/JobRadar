/** The free limits that open the upgrade sheet (M1). */
export type PaywallContext =
  "lettres" | "messages" | "cv" | "offres" | "externes" | "entretien";

export const PAYWALL: Record<PaywallContext, { title: string; text: string }> =
  {
    lettres: {
      title: "Tes 3 lettres du mois sont utilisées",
      text: "Avec un pass, prépare autant de candidatures que tu veux : CV adapté et lettre pour chaque offre.",
    },
    messages: {
      title: "Tes messages du jour avec Radar sont utilisés",
      text: "Avec un pass, continue la conversation tout de suite, sans attendre demain.",
    },
    cv: {
      title: "Ton CV refait gratuit est déjà utilisé",
      text: "Avec un pass, Radar refait ton CV autant de fois que tu veux. Tu peux toujours modifier ton CV actuel.",
    },
    externes: {
      title: "Tes offres externes du mois sont utilisées",
      text: "Avec un pass, ajoute toutes les offres vues sur Facebook, WhatsApp ou ailleurs, avec ton score pour chacune.",
    },
    offres: {
      title: "Tu as vu tes 10 meilleures offres de la semaine",
      text: "Avec un pass, Radar te montre toutes les offres qui te correspondent, classées par score.",
    },
    entretien: {
      title: "Tes avis d’entretien du mois sont utilisés",
      text: "Avec un pass, Radar relit jusqu’à 60 réponses d’entraînement par mois. Les questions et conseils restent libres.",
    },
  };

export const isPaywallContext = (v: unknown): v is PaywallContext =>
  typeof v === "string" && v in PAYWALL;

/** Link to the passes page with the chosen plan, the reason and where to come back. */
export function passHref(
  context: PaywallContext,
  depuis: string,
  plan?: string,
): string {
  const q = new URLSearchParams({ limite: context, depuis });
  if (plan) q.set("plan", plan);
  return `/profil/abonnement?${q.toString()}#choisir`;
}

/** What the upgrade sheet shows of a plan. */
export type SheetOffer = {
  code: string;
  name: string;
  amountFcfa: number;
  durationDays: number | null;
  tagline: string | null;
  highlight: boolean;
};
