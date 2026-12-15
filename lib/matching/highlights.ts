import type { MatchProfile, MatchReason } from "./score";
import { baseCity, commune, sameSkill } from "./score";

/**
 * The 2 or 3 short reasons shown on an offer card (chantier 2). Each one is a fact
 * read from the offer and the user's profile: no reason is shown when the data is
 * missing, and nothing is guessed.
 */

export type CardJob = {
  city: string | null;
  skills: string[];
  salaryMin: number | null;
  salaryMax: number | null;
  contractType: string | null;
};

export function shortReasons(
  profile: MatchProfile | null,
  job: CardJob,
  max = 3,
): MatchReason[] {
  const out: MatchReason[] = [];
  if (profile) {
    const found = job.skills.filter((s) =>
      profile.skills.some((p) => sameSkill(p, s)),
    );
    if (found.length === 1)
      out.push({ ok: true, text: `Compétence ${found[0]} trouvée` });
    else if (found.length > 1)
      out.push({
        ok: true,
        text: `${found.length} compétences trouvées : ${found.slice(0, 2).join(", ")}`,
      });

    if (job.city && /t[ée]l[ée]travail/i.test(job.city))
      out.push({ ok: true, text: "Télétravail" });
    else {
      const mine = baseCity(profile.city);
      if (mine && mine === baseCity(job.city)) {
        const a = commune(profile.city);
        const b = commune(job.city);
        out.push({
          ok: true,
          text: a && b && a === b ? "Dans ta commune" : "Ville proche",
        });
      }
    }

    if (
      job.contractType &&
      profile.contracts.includes(job.contractType as never)
    )
      out.push({ ok: true, text: `${job.contractType} recherché` });
  }
  if (job.salaryMin || job.salaryMax)
    out.push({ ok: true, text: "Salaire indiqué" });
  return out.slice(0, max);
}

/** Recent offer with few JobRadar applicants: the user can be among the first. */
export const EARLY = { maxHours: 72, maxApplicants: 5 } as const;

export function isEarlyApplicant(
  publishedAt: string | null,
  applicants: number | null,
  now = new Date(),
): boolean {
  if (!publishedAt || applicants === null) return false;
  const hours = (now.getTime() - Date.parse(publishedAt)) / 3_600_000;
  return (
    hours >= 0 && hours <= EARLY.maxHours && applicants < EARLY.maxApplicants
  );
}
