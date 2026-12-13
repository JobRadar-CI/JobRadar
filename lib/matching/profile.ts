import type { CvProfile } from "@/lib/cv/schema";
import { monthsOfExperience } from "@/lib/cv/score";
import type { MatchProfile } from "./score";

export type AccountFields = {
  city: string | null;
  mobility: string | null;
  targetRole: string | null;
  yearsExperience: number | null;
};

/** What matching knows about the user: profile fields first, then the (improved) CV. */
export function buildMatchProfile(
  cv: CvProfile | null,
  account: AccountFields,
  answers: Record<string, string> = {},
  now?: string,
): MatchProfile {
  const months = cv ? monthsOfExperience(cv, now) : 0;
  return {
    headline:
      account.targetRole ?? cv?.headline ?? cv?.experiences[0]?.title ?? null,
    city: account.city ?? cv?.identity.city ?? answers.city ?? null,
    mobility: account.mobility,
    yearsExperience:
      account.yearsExperience ??
      (cv && cv.experiences.length ? Math.floor(months / 12) : null),
    contracts: [],
    skills: cv?.skills ?? [],
  };
}

/** Text embedded for the profile: the job sought first, then what the user has done. */
export function profileEmbeddingText(
  cv: CvProfile | null,
  match: MatchProfile,
): string {
  const jobs = cv?.experiences.slice(0, 4) ?? [];
  return [
    match.headline ?? "",
    match.headline ?? "",
    match.skills.join(", "),
    ...jobs.flatMap((e) => [e.title, ...e.bullets.slice(0, 4)]),
    cv?.summary ?? "",
    ...(cv?.education.slice(0, 2).map((e) => e.degree) ?? []),
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, 4000);
}
