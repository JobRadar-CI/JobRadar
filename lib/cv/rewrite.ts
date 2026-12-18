import { z } from "zod";
import { fromMonthIndex, parseDateRange } from "./dates";
import { splitRole } from "./parse-text";
import { metricTemplateFor, recentExperiences } from "./questions";
import {
  cvProfileSchema,
  type CvAnalysis,
  type CvAnswers,
  type CvProfile,
} from "./schema";
import { findGaps, monthsOfExperience, scoreCv } from "./score";

/**
 * Rule-based rewriter (CLAUDE.md §11): rebuilds the CV from the original document and the
 * user's answers only. Every addition is listed in `changes` so the user sees it
 * highlighted before any PDF is produced. It never invents a fact.
 */

export const cvChangeSchema = z.object({
  /** What to highlight: "summary", "headline", "bullet:<text>", "skill:<name>", … */
  key: z.string().max(500),
  label: z.string().max(60),
  before: z.string().max(1500).nullable(),
  after: z.string().max(1500),
  /** Where the new content comes from: "answer:<question id>" or "cv". */
  source: z.string().max(80),
});
export type CvChange = z.infer<typeof cvChangeSchema>;

export const LABELS = {
  summary: "Profil ajouté",
  metric: "Résultats chiffrés",
  headline: "Poste visé",
  gap: "Période expliquée",
  skills: "Compétences ajoutées",
  languages: "Langues ajoutées",
  education: "Formation ajoutée",
  experience: "Expérience ajoutée",
} as const;

export type Identity = CvProfile["identity"];

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const tidy = (s: string) =>
  capitalize(
    s
      .trim()
      .replace(/\s+/g, " ")
      .replace(/[.;,]+$/, ""),
  );
const same = (a: string, b: string) =>
  a.localeCompare(b, "fr", { sensitivity: "base" }) === 0;

/** Answers that do not belong on a CV (they stay private, e.g. for interview prep). */
const NOT_ON_CV = new Set([
  "Je cherchais un emploi",
  "Une raison personnelle",
  "Je veux changer de métier",
  "Je n'ai pas encore travaillé",
  "Personne, je travaillais seul(e)",
  "Un logiciel de gestion (SAP, Sage…)",
  "Je suis en poste, je regarde",
]);

const GAP_TITLES: Record<string, string> = {
  "Une formation": "Formation",
  "Des missions en freelance": "Missions en freelance",
};

const AVAILABILITY: Record<string, string> = {
  "Tout de suite": "Disponible immédiatement.",
  "Sous 1 mois": "Disponible sous 1 mois.",
  "Sous 3 mois": "Disponible sous 3 mois.",
};

/** "Word et Excel, Sage" → ["Word", "Excel", "Sage"]. */
function splitAnswerList(answer: string): string[] {
  return answer
    .replace(/^les\s+/i, "")
    .split(/\s*(?:,|;|\bet\b|\+|\/)\s*/i)
    .map((s) => tidy(s.replace(/\(.*?\)/g, "")))
    .filter((s) => s.length >= 2 && s.length <= 60);
}

const byNewest = (
  a: CvProfile["experiences"][number],
  b: CvProfile["experiences"][number],
) =>
  (b.current ? "9999" : (b.end ?? b.start ?? "")).localeCompare(
    a.current ? "9999" : (a.end ?? a.start ?? ""),
  ) || (b.start ?? "").localeCompare(a.start ?? "");

export type RewriteInput = {
  original: CvProfile;
  analysis: Pick<CvAnalysis, "questions">;
  answers: CvAnswers;
  /** Contact details the user gave at sign-up, used only where the CV has none. */
  account?: Partial<Identity>;
  now?: string;
};

export type RewriteResult = { profile: CvProfile; changes: CvChange[] };

export function rewriteCv({
  original,
  analysis,
  answers,
  account,
  now,
}: RewriteInput): RewriteResult {
  const profile: CvProfile = structuredClone(original);
  const changes: CvChange[] = [];
  const answerOf = (id: string) => {
    const a = answers[id]?.trim();
    return a && analysis.questions.some((q) => q.id === id) && !NOT_ON_CV.has(a)
      ? a
      : null;
  };

  for (const key of ["fullName", "email", "phone", "city"] as const) {
    profile.identity[key] ??= account?.[key] ?? null;
  }
  for (const job of profile.experiences)
    job.bullets = job.bullets.map(tidy).filter(Boolean);

  // Figures for the most recent jobs (metric-1 … metric-3).
  recentExperiences(original).forEach((job, i) => {
    const id = `metric-${i + 1}`;
    const answer = answerOf(id);
    if (!answer) return;
    // "Environ 80" reads "environ 80" after the colon; acronyms ("SAP") keep their case.
    const figure = answer
      .replace(/[.]+$/, "")
      .replace(/^(\p{Lu})(?=\p{Ll})/u, (c) => c.toLowerCase());
    const bullet = `${metricTemplateFor(job.title).label} : ${figure}`;
    profile.experiences[job.index]!.bullets.unshift(bullet);
    changes.push({
      key: `bullet:${bullet}`,
      label: LABELS.metric,
      before: null,
      after: bullet,
      source: `answer:${id}`,
    });
  });

  // Explained gaps become a dated line of the career.
  findGaps(original, now).forEach((gap, i) => {
    const id = `gap-${i + 1}`;
    const answer = answerOf(id);
    if (!answer) return;
    const title = GAP_TITLES[answer] ?? tidy(answer).slice(0, 160);
    profile.experiences.push({
      title,
      company: null,
      city: null,
      start: fromMonthIndex(gap.from),
      end: fromMonthIndex(gap.to),
      current: false,
      bullets: [],
    });
    changes.push({
      key: `exp:${title}`,
      label: LABELS.gap,
      before: null,
      after: title,
      source: `answer:${id}`,
    });
  });

  // First job, when the user had no CV.
  const lastJob = answerOf("last-job");
  if (lastJob) {
    const range = parseDateRange(lastJob);
    const role = splitRole(range ? lastJob.replace(range.match, "") : lastJob);
    const title = tidy(role.title || lastJob).slice(0, 160);
    profile.experiences.push({
      title,
      company: role.company ? tidy(role.company) : null,
      city: role.city,
      start: range?.start ?? null,
      end: range?.end ?? null,
      current: range?.current ?? false,
      bullets: [],
    });
    changes.push({
      key: `exp:${title}`,
      label: LABELS.experience,
      before: null,
      after: title,
      source: "answer:last-job",
    });
  }

  const education = answerOf("education");
  if (education) {
    const year = education.match(/\b(19[6-9]\d|20\d{2})\b/)?.[0] ?? null;
    const degree = tidy(
      education.replace(/,?\s*\b(19[6-9]\d|20\d{2})\b/, ""),
    ).slice(0, 200);
    profile.education.unshift({ degree, school: null, year });
    changes.push({
      key: `edu:${degree}`,
      label: LABELS.education,
      before: null,
      after: degree,
      source: "answer:education",
    });
  }

  const skills = answerOf("skills");
  if (skills) {
    for (const skill of splitAnswerList(skills)) {
      if (profile.skills.some((s) => same(s, skill))) continue;
      profile.skills.push(skill);
      changes.push({
        key: `skill:${skill}`,
        label: LABELS.skills,
        before: null,
        after: skill,
        source: "answer:skills",
      });
    }
  }

  const languages = answerOf("languages");
  if (languages) {
    const list = splitAnswerList(languages.replace(/une langue locale/i, ""));
    for (const language of list) {
      if (
        profile.languages.some((l) =>
          same(l.split(/\s|\(/)[0]!, language.split(/\s|\(/)[0]!),
        )
      )
        continue;
      profile.languages.push(language);
      changes.push({
        key: `lang:${language}`,
        label: LABELS.languages,
        before: null,
        after: language,
        source: "answer:languages",
      });
    }
  }

  profile.experiences.sort(byNewest);
  const latest = profile.experiences.find(
    (e) => !Object.values(GAP_TITLES).includes(e.title),
  );

  const target = answerOf("target-role");
  if (target) {
    const headline =
      target === "Le même métier, avec plus de responsabilités"
        ? (latest?.title ?? null)
        : tidy(target);
    if (headline && headline !== profile.headline) {
      changes.push({
        key: "headline",
        label: LABELS.headline,
        before: profile.headline,
        after: headline,
        source: "answer:target-role",
      });
      profile.headline = headline;
    }
  }

  // Profile summary built only from facts already on the CV or in the answers.
  if (!profile.summary) {
    const role = profile.headline ?? latest?.title;
    // Explained gaps (training, freelance…) are not counted as years of experience.
    const gapTitles = new Set(
      changes.filter((c) => c.label === LABELS.gap).map((c) => c.after),
    );
    const worked = {
      ...profile,
      experiences: profile.experiences.filter((e) => !gapTitles.has(e.title)),
    };
    const years = Math.floor(monthsOfExperience(worked, now) / 12);
    const jobs = profile.experiences
      .filter((e) => e.company)
      .slice(0, 2)
      .map((e) => `${e.title} chez ${e.company}`);
    const sentences: string[] = [];
    if (role) {
      let first = role;
      if (years >= 1)
        first += `, ${years} an${years > 1 ? "s" : ""} d'expérience`;
      if (jobs.length) first += ` (${jobs.join(", ")})`;
      sentences.push(`${first}.`);
    }
    const metric = profile.experiences
      .flatMap((e) => e.bullets)
      .find((b) => changes.some((c) => c.after === b));
    if (metric) sentences.push(`${metric}.`);
    if (profile.skills.length) {
      const top = profile.skills.slice(0, 3);
      sentences.push(
        `Maîtrise de ${top.length > 1 ? `${top.slice(0, -1).join(", ")} et ${top.at(-1)}` : top[0]}.`,
      );
    }
    const availability = AVAILABILITY[answers.availability ?? ""];
    if (availability && analysis.questions.some((q) => q.id === "availability"))
      sentences.push(availability);
    if (sentences.length) {
      profile.summary = sentences.join(" ").slice(0, 1500);
      changes.push({
        key: "summary",
        label: LABELS.summary,
        before: null,
        after: profile.summary,
        source: "cv+answers",
      });
    }
  }

  return { profile: cvProfileSchema.parse(profile), changes };
}

/** Plain text of a CV, for word counts and the "after" score. */
export function cvToText(p: CvProfile): string {
  return [
    p.identity.fullName,
    p.headline,
    p.summary,
    ...p.experiences.flatMap((e) => [e.title, e.company, ...e.bullets]),
    ...p.education.map((e) => `${e.degree} ${e.school ?? ""}`),
    ...p.skills,
    ...p.languages,
    ...p.certifications,
  ]
    .filter(Boolean)
    .join("\n");
}

/** Score of the rewritten CV (one page with our templates). */
export function scoreAfter(profile: CvProfile, now?: string): number {
  return scoreCv({
    profile,
    wordCount: cvToText(profile).split(/\s+/).length,
    pages: 1,
    now,
  }).score;
}
