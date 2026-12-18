export type PlanFeature = { label: string; value: string };

/**
 * One feature per line, "Libellé : valeur" (value "oui" shows a tick on the passes
 * page). Lines without a label or a value are ignored; 12 lines at most.
 */
export function parseFeatures(text: string): PlanFeature[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .flatMap((l) => {
      const i = l.indexOf(":");
      if (i < 1) return [];
      const label = l.slice(0, i).trim();
      const value = l.slice(i + 1).trim();
      return label && value ? [{ label, value }] : [];
    })
    .slice(0, 12);
}

export function featuresToText(features: unknown): string {
  return Array.isArray(features)
    ? features
        .filter(
          (f): f is PlanFeature =>
            !!f &&
            typeof f === "object" &&
            typeof (f as PlanFeature).label === "string" &&
            typeof (f as PlanFeature).value === "string",
        )
        .map((f) => `${f.label} : ${f.value}`)
        .join("\n")
    : "";
}

export const LIMIT_FIELDS = [
  { key: "agent_messages_per_day", label: "Messages à Radar par jour" },
  { key: "cover_letters_per_month", label: "Lettres par mois" },
  { key: "matches_per_week", label: "Offres recommandées par semaine" },
  { key: "cv_generations_total", label: "CV refaits (au total)" },
] as const;
