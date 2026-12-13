import { cvToText } from "./rewrite";
import type { CvProfile, CvQuestion } from "./schema";
import { scoreCv } from "./score";

/** "Mon CV" space (M3): what is left to improve, and share links. */

export type CvTip = {
  id: string;
  label: string;
  /** Points the CV can still win on this criterion. */
  points: number;
  href: string;
  action: string;
};

export const SHARE_DAYS = 7;

const EDIT = "/onboarding/cv-refait/modifier?depuis=cv";
const ask = (id: string) =>
  `/onboarding/questions?q=${encodeURIComponent(id)}&depuis=cv`;

/** "Chez **Lagune Logistique**, combien…" → "Lagune Logistique". */
const subject = (q: CvQuestion) => q.text.match(/\*\*(.+?)\*\*/)?.[1] ?? null;

/**
 * Criteria of the score not reached yet, each with the action that fixes it: the
 * matching question of Radar when there is one, otherwise the hand editor. A CV the
 * user edited by hand no longer takes answers, so it always goes to the editor.
 */
export function improvementTips(
  profile: CvProfile,
  questions: CvQuestion[],
  { userEdited = false, now }: { userEdited?: boolean; now?: string } = {},
): CvTip[] {
  const { criteria } = scoreCv({
    profile,
    wordCount: cvToText(profile).split(/\s+/).length,
    pages: 1,
    now,
  });
  const question = (prefix: string) =>
    userEdited ? undefined : questions.find((q) => q.id.startsWith(prefix));
  const tips: CvTip[] = [];

  for (const c of criteria) {
    const points = c.max - c.points;
    if (points <= 0) continue;
    switch (c.id) {
      case "metrics": {
        const q = question("metric-");
        const where = q ? subject(q) : null;
        tips.push({
          id: c.id,
          label: where
            ? `Ajoute un chiffre à ton poste chez ${where}`
            : "Ajoute des résultats chiffrés à tes expériences",
          points,
          href: q ? ask(q.id) : EDIT,
          action: q ? "Répondre" : "Modifier",
        });
        break;
      }
      case "summary": {
        const q = question("target-role");
        tips.push({
          id: c.id,
          label: "Ajoute une phrase de profil en haut de ton CV",
          points,
          href: q ? ask(q.id) : EDIT,
          action: q ? "Répondre" : "Modifier",
        });
        break;
      }
      case "dates": {
        const q = question("gap-");
        const when = q ? subject(q) : null;
        tips.push({
          id: c.id,
          label: when
            ? `Explique ce que tu faisais à partir de ${when}`
            : "Complète les dates de tes expériences",
          points,
          href: q ? ask(q.id) : EDIT,
          action: q ? "Répondre" : "Modifier",
        });
        break;
      }
      case "skills": {
        const q = question("skills");
        tips.push({
          id: c.id,
          label: "Montre plus de compétences clés (8 ou plus)",
          points,
          href: q ? ask(q.id) : EDIT,
          action: q ? "Répondre" : "Modifier",
        });
        break;
      }
      case "contact":
        tips.push({
          id: c.id,
          label: profile.identity.phone
            ? "Ajoute ton adresse e-mail"
            : "Ajoute ton numéro de téléphone",
          points,
          href: profile.identity.phone ? EDIT : "/profil/informations",
          action: "Ajouter",
        });
        break;
      default:
        tips.push({
          id: c.id,
          label:
            c.id === "ats"
              ? "Complète les rubriques expérience, formation et compétences"
              : "Étoffe ton CV : il manque des détails",
          points,
          href: EDIT,
          action: "Modifier",
        });
    }
  }
  return tips.sort((a, b) => b.points - a.points);
}

/** A random, unguessable share token (base64url, 43 characters). */
export function newShareToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Buffer.from(bytes).toString("base64url");
}

export function shareExpiry(now = new Date()): Date {
  return new Date(now.getTime() + SHARE_DAYS * 86_400_000);
}

/** The active share link of a CV, or null when there is none or it expired. */
export function activeShare(
  row: { share_token: string | null; share_expires_at: string | null } | null,
  now = Date.now(),
): { token: string; expiresAt: string } | null {
  if (!row?.share_token || !row.share_expires_at) return null;
  return Date.parse(row.share_expires_at) > now
    ? { token: row.share_token, expiresAt: row.share_expires_at }
    : null;
}
