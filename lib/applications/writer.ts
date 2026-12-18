import type { CvExperience, CvProfile } from "@/lib/cv/schema";
import { hasMetric, monthsOfExperience } from "@/lib/cv/score";
import { normalize as fold } from "@/lib/cv/parse-text";
import { sameSkill } from "@/lib/matching/score";
import type { ApplicationDrafts, DraftJob } from "./schema";

/**
 * Rule-based application writer (no AI call). Every sentence is built from facts found in
 * the user's CV or in the offer: nothing is invented (CLAUDE.md §9). The main model
 * will take over behind the same functions once the Anthropic key is approved.
 */

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const trimDot = (s: string) => s.trim().replace(/[.;:,\s]+$/, "");

/** "A", "A et B", "A, B et C". */
export function listFr(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} et ${items.at(-1)}`;
}

/** "chez Lagune Logistique" / "chez Ébène" / "" */
const at = (company: string | null) => (company ? ` chez ${company}` : "");

/** "d’Ébène" vs "de Lagune": French elision before a vowel or a mute h. */
const de = (word: string) =>
  /^[aeiouyhéèêàâîôûœ]/i.test(word) ? `d’${word}` : `de ${word}`;

function yearOf(exp: CvExperience | undefined): string | null {
  return exp?.start ? exp.start.slice(0, 4) : null;
}

/** Skills the offer asks for that the CV already lists (offer wording kept). */
export function matchedSkills(cv: CvProfile, job: DraftJob): string[] {
  return job.skills.filter((s) => cv.skills.some((c) => sameSkill(c, s)));
}

export function missingSkills(cv: CvProfile, job: DraftJob): string[] {
  const have = matchedSkills(cv, job);
  return job.skills.filter((s) => !have.includes(s));
}

/** First result with a figure in the two most recent jobs: the strongest proof. */
export function bestResult(cv: CvProfile): string | null {
  for (const exp of cv.experiences.slice(0, 2)) {
    const bullet = exp.bullets.find(hasMetric);
    if (bullet) return trimDot(bullet);
  }
  return null;
}

function relevance(text: string, job: DraftJob): number {
  const t = fold(text);
  const words = fold(job.title)
    .split(/\s+/)
    .filter((w) => w.length > 3);
  return (
    job.skills.filter((s) => t.includes(fold(s))).length * 2 +
    words.filter((w) => t.includes(w)).length +
    (hasMetric(text) ? 1 : 0)
  );
}

/**
 * CV adapted to one offer: the same content, reordered so the recruiter sees first
 * what the offer asks for. Nothing is added or rewritten.
 */
export function tailorCv(
  cv: CvProfile,
  job: DraftJob,
): { profile: CvProfile; highlights: string[] } {
  const matched = cv.skills.filter((c) =>
    job.skills.some((s) => sameSkill(c, s)),
  );
  const skills = [...matched, ...cv.skills.filter((c) => !matched.includes(c))];
  const experiences = cv.experiences.map((exp) => ({
    ...exp,
    bullets: exp.bullets
      .map((b, i) => ({ b, i, r: relevance(b, job) }))
      .sort((x, y) => y.r - x.r || x.i - y.i)
      .map(({ b }) => b),
  }));

  const highlights: string[] = [];
  if (matched.length)
    highlights.push(`${listFr(matched.slice(0, 3))} mis en avant`);
  const result = bestResult(cv);
  if (result)
    highlights.push("Tes résultats chiffrés en tête de tes expériences");
  if (!highlights.length)
    highlights.push("Expériences les plus proches du poste en tête");

  return { profile: { ...cv, skills, experiences }, highlights };
}

type Facts = {
  name: string | null;
  current: CvExperience | undefined;
  years: number;
  result: string | null;
  matched: string[];
  missing: string[];
};

function facts(cv: CvProfile, job: DraftJob, now?: string): Facts {
  return {
    name: cv.identity.fullName,
    current: cv.experiences[0],
    years: Math.floor(monthsOfExperience(cv, now) / 12),
    result: bestResult(cv),
    matched: matchedSkills(cv, job),
    missing: missingSkills(cv, job),
  };
}

function introLine(f: Facts): string | null {
  const c = f.current;
  if (!c) return null;
  const since = yearOf(c);
  if (c.current) {
    return `${c.title}${at(c.company)}${since ? ` depuis ${since}` : ""}`;
  }
  return `${c.title}${at(c.company)}`;
}

function experienceSentence(f: Facts): string {
  const c = f.current;
  if (!c) return "";
  const since = yearOf(c);
  // Gender-neutral on purpose: the CV does not say how the user wants to be addressed.
  const years = f.years >= 2 ? `Avec ${f.years} ans d’expérience, ` : "";
  if (c.current) {
    return `${years}j’occupe actuellement le poste de ${c.title}${at(c.company)}${since ? ` depuis ${since}` : ""}.`;
  }
  return `${years}j’ai occupé le poste de ${c.title}${at(c.company)}.`;
}

function skillsSentence(f: Facts): string {
  if (!f.matched.length) return "";
  return `Vous demandez ${listFr(f.matched.slice(0, 3))} : ce sont des compétences que j’ai mises en pratique dans mon travail.`;
}

const signature = (f: Facts) => (f.name ? `\n\n${f.name}` : "");

function letterStandard(f: Facts, job: DraftJob): string {
  const target = `${job.title}${at(job.company)}`;
  const parts = [
    "Madame, Monsieur,",
    [
      `Je vous propose ma candidature au poste de ${target}.`,
      experienceSentence(f),
    ]
      .filter(Boolean)
      .join(" "),
    [
      f.result ? `Un exemple concret : ${lowerFirst(f.result)}.` : "",
      skillsSentence(f),
    ]
      .filter(Boolean)
      .join(" "),
    "Je souhaite vous présenter ma motivation lors d’un entretien.",
    "Veuillez agréer, Madame, Monsieur, mes salutations distinguées.",
  ].filter(Boolean);
  return parts.join("\n\n") + signature(f);
}

function letterShort(f: Facts, job: DraftJob): string {
  const lines = [
    "Madame, Monsieur,",
    [
      `Votre offre de ${job.title} correspond à mon parcours.`,
      f.current ? `${introLine(f)}.` : "",
      f.result ? `${trimDot(f.result)}.` : "",
    ]
      .filter(Boolean)
      .join(" "),
    "Mon CV est joint : je suis disponible pour un entretien quand vous le souhaitez.",
    "Bien cordialement,",
  ];
  return lines.join("\n\n") + signature(f);
}

function letterFormal(f: Facts, job: DraftJob): string {
  const company = job.company ? ` au sein ${de(job.company)}` : "";
  const parts = [
    "Madame, Monsieur,",
    [
      `J’ai l’honneur de vous adresser ma candidature au poste de ${job.title}${company}.`,
      experienceSentence(f),
    ]
      .filter(Boolean)
      .join(" "),
    [
      f.result
        ? `Je me permets de citer un résultat obtenu dans mes fonctions : ${lowerFirst(f.result)}.`
        : "",
      skillsSentence(f),
    ]
      .filter(Boolean)
      .join(" "),
    "Je me tiens à votre entière disposition pour un entretien, à la date qui vous conviendra.",
    "Je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées.",
  ].filter(Boolean);
  return parts.join("\n\n") + signature(f);
}

function whatsapp(f: Facts, job: DraftJob): string {
  const who = f.name ? `Je m’appelle ${f.name}` : "Je vous écris";
  const role = f.current
    ? `, ${f.current.title}${f.years >= 2 ? ` avec ${f.years} ans d’expérience` : ""}`
    : "";
  return [
    "Bonjour,",
    `${who}${role}. Votre offre de ${job.title}${at(job.company)} m’intéresse beaucoup.`,
    f.matched.length
      ? `J’ai l’expérience de ${listFr(f.matched.slice(0, 2))}, demandés dans l’annonce.`
      : "",
    "Je vous envoie mon CV en PDF. Je suis disponible pour en parler quand vous le souhaitez.",
    "Merci et bonne journée !",
  ]
    .filter(Boolean)
    .join("\n");
}

function followUp(f: Facts, job: DraftJob): string {
  return [
    "Bonjour,",
    `Je me permets de revenir vers vous au sujet de ma candidature au poste de ${job.title}${at(job.company)}.`,
    "Le poste m’intéresse toujours beaucoup et je reste disponible pour un entretien.",
    f.result ? `Pour rappel : ${lowerFirst(f.result)}.` : "",
    `Merci pour votre retour.${f.name ? `\n${f.name}` : ""}`,
  ]
    .filter(Boolean)
    .join("\n");
}

function tips(f: Facts, job: DraftJob): string[] {
  const subject = `Candidature ${job.title}${f.name ? `, ${f.name}` : ""}`;
  const list = [`Envoie ton CV en PDF, objet : « ${subject} »`];
  if (f.result) {
    list.push(
      `Cite ton résultat « ${trimDot(f.result)} » dès la première phrase`,
    );
  } else {
    list.push(
      "Ajoute un résultat chiffré (commandes, clients, chiffre d’affaires) : c’est ce que les recruteurs lisent en premier",
    );
  }
  if (f.missing.length) {
    list.push(
      `L’offre demande aussi ${listFr(f.missing.slice(0, 2))} : si tu l’as déjà pratiqué, dis-le dans ton message`,
    );
  }
  list.push("Relance dans 5 jours : je te le rappellerai");
  return list;
}

/** Everything Radar prepares for one application. */
export function writeDrafts(
  cv: CvProfile,
  job: DraftJob,
  now?: string,
): ApplicationDrafts {
  const f = facts(cv, job, now);
  const letters = {
    standard: letterStandard(f, job),
    court: letterShort(f, job),
    formel: letterFormal(f, job),
  };
  return {
    letters,
    whatsapp: whatsapp(f, job),
    email: {
      subject: `Candidature ${job.title}${f.name ? ` – ${f.name}` : ""}`,
      body: letters.standard.replace(
        "Veuillez agréer",
        "Vous trouverez mon CV en pièce jointe.\n\nVeuillez agréer",
      ),
    },
    followUp: followUp(f, job),
    tips: tips(f, job),
    highlights: tailorCv(cv, job).highlights,
  };
}
