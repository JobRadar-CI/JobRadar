import { shortCity } from "@/lib/jobs/display";

type Groupable = {
  title: string;
  company: string | null;
  city: string | null;
  score: number | null;
  otherCities: string[];
};

const key = (job: Groupable) =>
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
    const k = key(job);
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
