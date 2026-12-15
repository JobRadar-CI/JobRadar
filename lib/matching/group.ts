import { shortCity } from "@/lib/jobs/display";

type Groupable = {
  title: string;
  company: string | null;
  city: string | null;
  score: number | null;
  otherCities: string[];
};

/** Same title + same company (case and accents ignored): one offer in several cities. */
export const offerKey = (job: { title: string; company: string | null }) =>
  `${job.title}|${job.company ?? ""}`
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/**
 * Same title + same company in several cities reads like a duplicate: show one
 * card (the first one, i.e. the best ranked) listing the other cities.
 * Offers without a company are never grouped. The database is untouched.
 */
export function groupSameOffers<T extends Groupable>(jobs: T[]): T[] {
  const groups = new Map<string, T>();
  const out: T[] = [];
  for (const job of jobs) {
    if (!job.company) {
      out.push(job);
      continue;
    }
    const k = offerKey(job);
    const first = groups.get(k);
    if (!first) {
      const copy = { ...job, otherCities: [...job.otherCities] };
      groups.set(k, copy);
      out.push(copy);
      continue;
    }
    const city = shortCity(job.city);
    if (
      city &&
      city !== shortCity(first.city) &&
      !first.otherCities.includes(city)
    ) {
      first.otherCities.push(city);
    }
  }
  return out;
}

/**
 * Ranking used everywhere an offer list is sorted for the user (dashboard, Radar,
 * list): best score first, then the newest, then a stable tie-break. The grouped
 * card keeps the first city, so the same order gives the same places everywhere.
 */
export function byScore(
  a: { id: string; score: number | null; publishedAt: string | null },
  b: { id: string; score: number | null; publishedAt: string | null },
): number {
  return (
    (b.score ?? -1) - (a.score ?? -1) ||
    (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "") ||
    a.id.localeCompare(b.id)
  );
}

/** "Abobo" or "2 villes : Abobo, Korhogo". */
export function citiesLabel(job: {
  city: string | null;
  otherCities: string[];
}): string | null {
  const main = shortCity(job.city);
  if (!job.otherCities.length) return main;
  const all = [main, ...job.otherCities].filter(Boolean);
  return `${all.length} villes : ${all.join(", ")}`;
}

/** Dashboard title, always consistent with the cards listed under it. */
export function dashboardHeadline(listed: number, newListed: number): string {
  if (!listed) return "Bienvenue sur JobRadar";
  const s = listed > 1 ? "s" : "";
  return newListed === listed
    ? `${listed} nouvelle${s} offre${s} pour toi`
    : `${listed} offre${s} pour toi aujourd’hui`;
}
