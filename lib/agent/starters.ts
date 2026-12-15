import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Chantier 4 · What Radar proposes when the chat opens: 3 or 4 actions chosen from
 * the profile with plain database reads. No AI call is made to choose them; a
 * "prompt" starter sends a message the existing intents already handle.
 */

export type Starter =
  | { id: string; label: string; hint?: string; kind: "link"; href: string }
  | { id: string; label: string; hint?: string; kind: "prompt"; text: string }
  | { id: string; label: string; hint?: string; kind: "draft"; text: string };

export type StarterFacts = {
  hasCv: boolean;
  improvedCv: boolean;
  cvScore: number | null;
  /** Recommendations scored 70 or more, not dismissed. */
  goodMatches: number;
  bestOffer: { title: string; company: string | null } | null;
  preferencesSet: boolean;
  interviews: number;
  followUpsDue: number;
};

export const GOOD_MATCH = 70;
const GOOD_CV = 80;
const MAX_STARTERS = 4;

const plural = (n: number, one: string, many: string) =>
  `${n} ${n > 1 ? many : one}`;

export function pickStarters(f: StarterFacts): Starter[] {
  const prefs: Starter = {
    id: "preferences",
    label: "Ajuster mes préférences",
    hint: f.preferencesSet
      ? "Métier, ville, contrat"
      : "Dis-moi ce que tu cherches",
    kind: "link",
    href: "/profil/recherche",
  };
  if (!f.hasCv)
    return [
      {
        id: "cv-upload",
        label: "Déposer mon CV",
        hint: "Pour que je te trouve des offres",
        kind: "link",
        href: "/onboarding/cv",
      },
      prefs,
      {
        id: "search",
        label: "Trouve-moi des offres",
        hint: "Je cherche dans le catalogue",
        kind: "prompt",
        text: "Trouve-moi des offres",
      },
    ];

  const list: Starter[] = [];
  list.push({
    id: "matches",
    label: "Voir mes meilleurs matchs",
    hint: f.goodMatches
      ? `${plural(f.goodMatches, "offre", "offres")} à ${GOOD_MATCH}+ pour toi`
      : "Triées par correspondance",
    kind: "link",
    href: "/offres",
  });
  if (f.interviews)
    list.push({
      id: "interview",
      label: "Préparer mon entretien",
      hint: "Questions probables et conseils",
      kind: "prompt",
      text: "J’ai un entretien, tu peux m’aider ?",
    });
  if (f.followUpsDue)
    list.push({
      id: "follow-up",
      label: "Relancer un recruteur",
      hint: plural(f.followUpsDue, "relance prévue", "relances prévues"),
      kind: "prompt",
      text: "Aide-moi à relancer le recruteur",
    });
  if (!f.preferencesSet) list.push(prefs);
  list.push(
    f.bestOffer
      ? {
          id: "question",
          label: "Poser une question sur une offre",
          hint: f.bestOffer.title,
          kind: "draft",
          text: `À propos de l’offre « ${f.bestOffer.title} »${
            f.bestOffer.company ? ` chez ${f.bestOffer.company}` : ""
          } : `,
        }
      : {
          id: "question",
          label: "Poser une question sur une offre",
          hint: "Colle le titre ou le texte",
          kind: "draft",
          text: "À propos de l’offre « ",
        },
  );
  if (!f.improvedCv || (f.cvScore !== null && f.cvScore < GOOD_CV))
    list.push({
      id: "cv-improve",
      label: "Améliorer mon CV",
      hint:
        f.cvScore !== null
          ? `Score actuel : ${f.cvScore}/100`
          : "Je te montre quoi changer",
      kind: "link",
      href: "/profil/cv",
    });
  if (f.preferencesSet) list.push(prefs);
  return list.slice(0, MAX_STARTERS);
}

type Db = SupabaseClient<Database>;

/** Cheap reads only (RLS: the user's own rows). Missing data never invents a starter. */
export async function loadStarterFacts(
  db: Db,
  userId: string,
): Promise<StarterFacts> {
  const now = new Date().toISOString();
  const [profile, cvs, matches, interviews, followUps] = await Promise.all([
    db
      .from("profiles")
      .select("target_role, target_roles, city")
      .eq("user_id", userId)
      .maybeSingle(),
    db
      .from("cv_documents")
      .select("kind, score, analysis")
      .eq("user_id", userId)
      .in("kind", ["improved", "original"])
      .order("updated_at", { ascending: false })
      .limit(6),
    db
      .from("job_matches")
      .select("score, job:jobs(title, company)")
      .eq("user_id", userId)
      .is("dismissed_at", null)
      .gte("score", GOOD_MATCH)
      .order("score", { ascending: false })
      .limit(50),
    db
      .from("applications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("status", "interview"),
    db
      .from("applications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .in("status", ["sent", "followed_up"])
      .lte("next_reminder_at", now),
  ]);
  const usable = (cvs.data ?? []).filter(
    (c) => c.kind === "improved" || c.analysis !== null,
  );
  const improved = usable.find((c) => c.kind === "improved");
  const scored = improved ?? usable[0];
  const visible = (matches.data ?? []).filter((m) => m.job);
  const best = visible[0]?.job ?? null;
  const p = profile.data;
  return {
    hasCv: usable.length > 0,
    improvedCv: Boolean(improved),
    cvScore: scored?.score ?? null,
    goodMatches: visible.length,
    bestOffer: best ? { title: best.title, company: best.company } : null,
    preferencesSet: Boolean(
      p && (p.target_role || (p.target_roles ?? []).length) && p.city,
    ),
    interviews: interviews.count ?? 0,
    followUpsDue: followUps.count ?? 0,
  };
}
