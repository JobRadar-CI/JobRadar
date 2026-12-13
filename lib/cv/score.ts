import { formatMonthIndex, monthIndex, nowYearMonth } from "./dates";
import type { CvProfile, Criterion } from "./schema";

/** A number, a percentage or an amount: "150 commandes", "+20 %", "3 M FCFA". */
const METRIC = /\d|%|\bfcfa\b|\bmillions?\b/i;

export type Gap = { from: number; to: number; months: number };

type Span = { start: number; end: number };

function spans(profile: CvProfile, now: string): Span[] {
  return profile.experiences
    .filter((e) => e.start)
    .map((e) => ({
      start: monthIndex(e.start!, "start"),
      end: monthIndex(e.current || !e.end ? now : e.end, "end"),
    }))
    .sort((a, b) => a.start - b.start);
}

function merged(list: Span[]): Span[] {
  const out: Span[] = [];
  for (const s of list) {
    const last = out[out.length - 1];
    if (last && s.start <= last.end + 1) last.end = Math.max(last.end, s.end);
    else out.push({ ...s });
  }
  return out;
}

/** Periods of more than 6 months without any job, between the first and the last job. */
export function findGaps(profile: CvProfile, now = nowYearMonth()): Gap[] {
  const m = merged(spans(profile, now));
  const gaps: Gap[] = [];
  for (let i = 1; i < m.length; i++) {
    const months = m[i]!.start - m[i - 1]!.end - 1;
    if (months > 6)
      gaps.push({ from: m[i - 1]!.end + 1, to: m[i]!.start - 1, months });
  }
  return gaps;
}

/** Total months worked, overlaps counted once. */
export function monthsOfExperience(
  profile: CvProfile,
  now = nowYearMonth(),
): number {
  return merged(spans(profile, now)).reduce(
    (sum, s) => sum + (s.end - s.start + 1),
    0,
  );
}

export const hasMetric = (text: string) => METRIC.test(text);

export type ScoreInput = {
  profile: CvProfile;
  wordCount: number;
  pages: number | null;
  now?: string;
};

export type ScoreResult = {
  score: number;
  criteria: Criterion[];
  strengths: string[];
  improvements: string[];
  gaps: Gap[];
};

/**
 * CV score out of 100 with explicit criteria (CLAUDE.md §11): profile at the top,
 * figures, length, date consistency, key skills, contact details, ATS readability.
 */
export function scoreCv({
  profile,
  wordCount,
  pages,
  now = nowYearMonth(),
}: ScoreInput): ScoreResult {
  const strengths: string[] = [];
  const improvements: string[] = [];
  const criteria: Criterion[] = [];
  const add = (
    id: Criterion["id"],
    label: string,
    points: number,
    max: number,
  ) =>
    criteria.push({
      id,
      label,
      points: Math.max(0, Math.min(max, Math.round(points))),
      max,
    });

  // Profile at the top (15)
  const summaryWords = profile.summary?.split(/\s+/).length ?? 0;
  add(
    "summary",
    "Profil en haut du CV",
    summaryWords >= 20 ? 15 : summaryWords > 0 ? 8 : 0,
    15,
  );
  if (summaryWords === 0) improvements.push("Profil en haut du CV absent");
  else if (summaryWords < 20)
    improvements.push("Profil en haut du CV trop court");

  // Figures (20): at least one measurable result per job, up to three jobs.
  const jobs = profile.experiences;
  const jobsWithMetric = jobs.filter((e) => e.bullets.some(hasMetric)).length;
  const expected = Math.min(3, jobs.length);
  add(
    "metrics",
    "Résultats chiffrés",
    expected ? (20 * Math.min(jobsWithMetric, expected)) / expected : 0,
    20,
  );
  if (jobs.length && jobsWithMetric === 0)
    improvements.push("Aucun résultat chiffré");
  else if (jobsWithMetric < expected)
    improvements.push("Peu de résultats chiffrés");
  else if (jobsWithMetric)
    strengths.push("Des résultats chiffrés dans ton parcours");

  // Length (15)
  let lengthPoints: number;
  if (pages !== null) lengthPoints = pages <= 2 ? 15 : pages === 3 ? 8 : 3;
  else
    lengthPoints =
      wordCount >= 200 && wordCount <= 900 ? 15 : wordCount < 120 ? 5 : 10;
  add("length", "Longueur", lengthPoints, 15);
  if (pages !== null && pages > 2)
    improvements.push(`Mise en page sur ${pages} pages`);
  else if (wordCount < 120)
    improvements.push("CV très court : il manque des détails");

  // Dates (15)
  const gaps = findGaps(profile, now);
  const dated = jobs.filter((e) => e.start).length;
  let datePoints = jobs.length ? (15 * dated) / jobs.length : 0;
  datePoints -= gaps.length * 5;
  add("dates", "Dates cohérentes", datePoints, 15);
  for (const gap of gaps.slice(0, 2)) {
    const year = Math.floor(gap.to / 12);
    improvements.push(`Trou de ${gap.months} mois non expliqué (${year})`);
  }
  if (jobs.length && dated < jobs.length)
    improvements.push("Dates manquantes sur certains postes");

  // Key skills (15)
  const skills = profile.skills.length;
  add(
    "skills",
    "Compétences clés",
    skills >= 8 ? 15 : skills >= 5 ? 11 : skills >= 2 ? 6 : 0,
    15,
  );
  if (skills < 5) improvements.push("Compétences clés peu visibles");

  // Contact (10)
  const { email, phone } = profile.identity;
  add("contact", "Coordonnées", (email ? 5 : 0) + (phone ? 5 : 0), 10);
  if (!phone) improvements.push("Numéro de téléphone absent");
  if (!email) improvements.push("Adresse e-mail absente");

  // ATS readability (10): readable text and the three main sections found.
  const sections = [
    jobs.length > 0,
    profile.education.length > 0,
    skills > 0,
  ].filter(Boolean).length;
  add(
    "ats",
    "Lisible par les logiciels de recrutement",
    wordCount < 50 ? 0 : 4 + 2 * sections,
    10,
  );

  // Strengths, from the content itself.
  const months = monthsOfExperience(profile, now);
  const latest = [...jobs].sort((a, b) =>
    (b.start ?? "").localeCompare(a.start ?? ""),
  )[0];
  if (months >= 12) {
    const years = Math.floor(months / 12);
    strengths.unshift(
      `${years} an${years > 1 ? "s" : ""} d'expérience${latest ? `, dernier poste : ${latest.title}` : ""}`,
    );
  } else if (latest) strengths.unshift(`Expérience : ${latest.title}`);
  if (skills >= 2) {
    const top = profile.skills.slice(0, 2);
    strengths.push(`Maîtrise de ${top.join(" et ")}`);
  }
  const degree = profile.education[0];
  if (degree)
    strengths.push([degree.degree, degree.school].filter(Boolean).join(", "));
  if (profile.languages.length >= 2)
    strengths.push(`Langues : ${profile.languages.slice(0, 3).join(", ")}`);

  const score = criteria.reduce((sum, c) => sum + c.points, 0);
  return {
    score,
    criteria,
    strengths: strengths.slice(0, 4),
    improvements: improvements.slice(0, 5),
    gaps,
  };
}

export function verdictFor(score: number): { verdict: string; detail: string } {
  if (score >= 80)
    return {
      verdict: "CV solide",
      detail: "Ton CV est clair et complet. Quelques détails à peaufiner.",
    };
  if (score >= 65)
    return {
      verdict: "Bon CV, à affiner",
      detail:
        "La base est bonne. Quelques précisions le rendront plus convaincant.",
    };
  if (score >= 40)
    return {
      verdict: "Bonne base, peu visible",
      detail:
        "Ton parcours est solide mais les recruteurs ne voient pas tes résultats.",
    };
  return {
    verdict: "À construire",
    detail: "Il manque l'essentiel. Avec tes réponses, Radar va le compléter.",
  };
}

/** What the questions can recover: the missing points of the criteria they address. */
export function targetScore(score: number, criteria: Criterion[]): number {
  const gain = criteria
    .filter((c) => ["summary", "metrics", "dates", "skills"].includes(c.id))
    .reduce((sum, c) => sum + (c.max - c.points) * 0.7, 0);
  // Rounded down to a multiple of 5: a cautious promise ("85+/100").
  return Math.min(90, Math.max(score, Math.floor((score + gain) / 5) * 5));
}

export { formatMonthIndex };
