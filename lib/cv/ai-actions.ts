"use server";

import { userSession } from "@/lib/applications/queries";
import { isServiceActive, SERVICES } from "@/lib/config/services";
import { checkQuota } from "@/lib/payments/billing";
import { askRewrite } from "./ai-client";
import { toSuggestions, type Suggestion } from "./ai-rewrite";
import { cvProfileSchema } from "./schema";

export type RewriteState =
  | { status: "ok"; suggestions: Suggestion[] }
  | { status: "error"; message: string };

const fail = (message: string): RewriteState => ({ status: "error", message });

/** Proposals for the CV shown in the builder. Nothing is saved here. */
export async function suggestRewriteAction(
  content: string,
  target: string,
): Promise<RewriteState> {
  if (!isServiceActive("anthropic"))
    return fail(SERVICES.anthropic.inactiveMessage);
  if (content.length > 100_000) return fail("CV trop long.");
  let parsed: ReturnType<typeof cvProfileSchema.safeParse>;
  try {
    parsed = cvProfileSchema.safeParse(JSON.parse(content));
  } catch {
    return fail("Contenu invalide.");
  }
  if (!parsed.success) return fail("Un champ est trop long. Raccourcis-le.");
  const profile = parsed.data;
  if (!profile.experiences.length && !profile.education.length)
    return fail("Ajoute d’abord une expérience ou une formation.");

  const session = await userSession();
  if (!session) return fail("Reconnecte-toi pour continuer.");
  const { data: account } = await session.db
    .from("profiles")
    .select("consent_ai_at")
    .eq("user_id", session.userId)
    .maybeSingle();
  if (!account?.consent_ai_at)
    return fail(
      "Autorise d’abord l’analyse par l’IA dans Profil, puis Confidentialité.",
    );
  const quota = await checkQuota(session.db, "agent_messages");
  if (!quota.allowed)
    return fail("Tu as atteint ta limite du jour avec Radar. Reviens demain.");

  const proposal = await askRewrite(profile, target.trim().slice(0, 200));
  if (!proposal)
    return fail("Radar n’a pas pu rédiger pour le moment. Réessaie.");
  return { status: "ok", suggestions: toSuggestions(profile, proposal) };
}
