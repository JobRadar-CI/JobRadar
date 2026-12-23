import type { CvProfile } from "@/lib/cv/schema";
import { monthsOfExperience } from "@/lib/cv/score";

/**
 * Which templates suit this CV. Plain rules on what the CV says: no AI call, so it is
 * free and gives the same answer twice. Rights and activation come from the catalog.
 */

type Rule = {
  reason: string;
  slugs: readonly string[];
  matches: (s: Signals) => boolean;
};

type Signals = { months: number; jobs: number; work: string };

const plain = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const words = (pattern: RegExp) => (s: Signals) => pattern.test(s.work);

// Most specific first: the first matching rules give the first suggestions.
const RULES: readonly Rule[] = [
  {
    reason: "Formation en tête, pour un premier emploi ou un stage",
    slugs: ["premier-emploi", "clair", "ivoire"],
    matches: (s) => s.months < 12,
  },
  {
    reason: "Compétences en tête, pour les métiers techniques",
    slugs: ["tech", "compact", "lagune"],
    matches: words(
      /\b(developpeu\w*|informati\w*|javascript|typescript|python|java|sql|reseaux?|systemes?|cybersecurite|devops|data)\b/,
    ),
  },
  {
    reason:
      "Sobre, formation mise en avant, pour l’enseignement et la recherche",
    slugs: ["academique", "ivoire", "plateau"],
    matches: words(
      /\b(enseignant\w*|professeur\w*|formateur|formatrice|chercheu\w*|recherche scientifique|doctorant\w*)\b/,
    ),
  },
  {
    reason: "Des couleurs et des formes, pour les métiers créatifs",
    slugs: ["creatif", "manguier", "moderne"],
    matches: words(
      /\b(graphi\w*|designer|design|photograph\w*|communication|community manager|marketing|video\w*)\b/,
    ),
  },
  {
    reason: "Élégant et classique, pour la finance, le droit et la direction",
    slugs: ["prestige", "plateau", "baobab"],
    matches: words(
      /\b(comptab\w*|finance\w*|audit\w*|juriste|juridique|directeur|directrice|banque)\b/,
    ),
  },
  {
    reason: "Visible et moderne, pour les métiers en contact avec les clients",
    slugs: ["moderne", "atlantique", "abidjan"],
    matches: words(
      /\b(commercial\w*|vente|vendeu\w*|accueil|receptionniste|hotesse|caissi\w*|client\w*|hotel\w*|restauration)\b/,
    ),
  },
  {
    reason: "Tient un long parcours sans déborder",
    slugs: ["compact", "chronologie", "savane"],
    matches: (s) => s.months >= 96 || s.jobs >= 5,
  },
  {
    reason: "Sobre et lisible : convient à tous les postes",
    slugs: ["clair", "moderne", "ivoire"],
    matches: () => true,
  },
];

export type Suggestion = { slug: string; reason: string; locked: boolean };

/**
 * Up to `count` templates for this CV, best first. At most one of them is reserved to
 * the pass when the user has none, so there is always something usable right away.
 */
export function recommendTemplates(
  profile: CvProfile,
  catalog: readonly { slug: string; tier: "free" | "pass" }[],
  hasPass: boolean,
  count = 3,
): Suggestion[] {
  const signals: Signals = {
    months: monthsOfExperience(profile),
    jobs: profile.experiences.length,
    work: plain(
      [
        profile.headline,
        ...profile.experiences.map((job) => job.title),
        ...profile.skills,
      ]
        .filter(Boolean)
        .join(" · "),
    ),
  };
  const tiers = new Map(catalog.map((t) => [t.slug, t.tier]));
  const picked: Suggestion[] = [];
  let lockedCount = 0;
  for (const rule of RULES.filter((r) => r.matches(signals))) {
    for (const slug of rule.slugs) {
      if (picked.length >= count) return picked;
      const tier = tiers.get(slug);
      if (!tier || picked.some((p) => p.slug === slug)) continue;
      const locked = tier === "pass" && !hasPass;
      if (locked && lockedCount >= 1) continue;
      if (locked) lockedCount++;
      picked.push({ slug, reason: rule.reason, locked });
    }
  }
  return picked;
}
