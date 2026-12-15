"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { enrichByRules } from "@/lib/jobs/enrich";
import { getEmbedder, toPgVector } from "@/lib/jobs/embed";
import { embeddingText } from "@/lib/jobs/pipeline";
import { MAX_AGE_DAYS } from "@/lib/jobs/normalize";
import { checkQuota } from "@/lib/payments/billing";
import { RATE_LIMIT_MESSAGE, withinRateLimit } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";
import {
  externalDraftSchema,
  getOfferExtractor,
  type ExternalDraft,
} from "./extract";
import { pageToText } from "./page";
import { checkUrl, safeFetchText } from "./safe-fetch";
import { readDraftForm, sourceKind, USER_SHARED_SOURCE } from "./form";

const DAY = 86_400_000;

export type AnalyseState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "quota" }
  | { status: "need_text"; message: string; sourceUrl: string | null }
  | { status: "draft"; draft: ExternalDraft; key: string };

export type SaveState =
  | { status: "idle" }
  | { status: "invalid"; message: string; fields: Record<string, string> };

const NEED_TEXT = {
  social:
    "Facebook, WhatsApp et les autres réseaux ne laissent pas lire leurs publications. Ouvre l’annonce, copie tout le texte et colle-le ici.",
  unreadable:
    "On n’a pas pu lire cette page. Ouvre l’annonce, copie tout le texte et colle-le ici.",
} as const;

async function session() {
  const db = await createClient();
  if (!db) return null;
  const { data } = await db.auth.getClaims();
  const userId = data?.claims?.sub;
  return userId ? { db, userId } : null;
}

/** Step 1: reads the link or the pasted text and returns editable fields. */
export async function analyseExternalOffer(
  _prev: AnalyseState,
  form: FormData,
): Promise<AnalyseState> {
  const raw = String(form.get("source") ?? "")
    .trim()
    .slice(0, 20_000);
  const previousUrl = String(form.get("sourceUrl") ?? "").trim() || null;
  if (raw.length < 8)
    return {
      status: "error",
      message:
        "Colle le lien ou le texte de l’annonce, puis touche « Ajouter ».",
    };
  const s = await session();
  if (!s)
    return { status: "error", message: "Ta session a expiré. Reconnecte-toi." };
  if (!(await withinRateLimit(s.db, "external_offer")))
    return { status: "error", message: RATE_LIMIT_MESSAGE };
  const quota = await checkQuota(s.db, "external_offers", true);
  if (!quota.allowed) return { status: "quota" };

  const kind = sourceKind(raw);
  let text = raw;
  let sourceUrl = previousUrl && checkUrl(previousUrl).ok ? previousUrl : null;
  let fields = {};
  if (kind.type === "url") {
    const check = checkUrl(kind.url);
    if (!check.ok && check.reason === "social")
      return {
        status: "need_text",
        message: NEED_TEXT.social,
        sourceUrl: kind.url,
      };
    if (!check.ok)
      return {
        status: "error",
        message:
          "Ce lien n’est pas valide. Colle l’adresse complète de l’annonce, ou son texte.",
      };
    const page = await safeFetchText(kind.url);
    if (!page.ok)
      return {
        status: "need_text",
        message: NEED_TEXT.unreadable,
        sourceUrl: kind.url,
      };
    const read = pageToText(page.body, page.contentType);
    if (read.text.length < 80 && !read.fields.title)
      return {
        status: "need_text",
        message: NEED_TEXT.unreadable,
        sourceUrl: kind.url,
      };
    text = read.text;
    fields = read.fields;
    sourceUrl = page.url;
  } else if (raw.length < 30) {
    return {
      status: "error",
      message:
        "Ce texte est trop court. Colle toute l’annonce : le poste, l’entreprise, le lieu…",
    };
  }

  const draft = await getOfferExtractor().extract({ text, fields, sourceUrl });
  // Counted once the offer is read (the costly step with a model adapter).
  const used = await checkQuota(s.db, "external_offers");
  if (!used.allowed) return { status: "quota" };
  return { status: "draft", draft, key: randomUUID() };
}

/** Step 2: saves the fields checked by the user as a private offer. */
export async function saveExternalOffer(
  _prev: SaveState,
  form: FormData,
): Promise<SaveState> {
  const fields = Object.fromEntries(
    [...form.entries()].map(([k, v]) => [k, String(v).slice(0, 8_000)]),
  );
  const read = readDraftForm(form);
  const parsed = externalDraftSchema.safeParse(read.draft);
  const problem = read.error ?? parsed.error?.issues[0]?.message;
  if (!parsed.success || read.error)
    return {
      status: "invalid",
      message: problem ?? "Vérifie les champs en rouge.",
      fields,
    };
  const draft = parsed.data;
  const today = new Date().toISOString().slice(0, 10);
  if (draft.deadline && draft.deadline < today)
    return {
      status: "invalid",
      message: "Cette date limite est déjà passée : vérifie la date.",
      fields,
    };

  const s = await session();
  if (!s)
    return {
      status: "invalid",
      message: "Ta session a expiré. Reconnecte-toi.",
      fields,
    };
  if (!(await withinRateLimit(s.db, "external_offer")))
    return { status: "invalid", message: RATE_LIMIT_MESSAGE, fields };

  const { data: source } = await s.db
    .from("job_sources")
    .select("id")
    .eq("kind", "user_shared")
    .eq("name", USER_SHARED_SOURCE)
    .maybeSingle();
  if (!source)
    return {
      status: "invalid",
      message: "Le service n’est pas encore ouvert.",
      fields,
    };

  const now = new Date();
  const expiresAt = draft.deadline
    ? new Date(`${draft.deadline}T23:59:59Z`)
    : new Date(now.getTime() + MAX_AGE_DAYS * DAY);
  const job = {
    title: draft.title,
    company: draft.company,
    city: draft.city,
    contractType: draft.contractType,
    description: draft.description,
    salaryMin: draft.salaryMin,
    salaryMax: draft.salaryMax,
    applyUrl: draft.sourceUrl,
  };
  const enrichment = enrichByRules({
    ...job,
    externalId: "external",
    country: "CI",
    currency: "XOF",
    skills: draft.skills,
    publishedAt: now,
    expiresAt,
  });
  const [vector] = await getEmbedder().embed([
    embeddingText(job, enrichment.skills),
  ]);
  const { data: saved, error } = await s.db
    .from("jobs")
    .insert({
      source_id: source.id,
      external_id: randomUUID(),
      owner_id: s.userId,
      title: draft.title,
      company: draft.company,
      city: draft.city,
      contract_type: draft.contractType,
      salary_min: draft.salaryMin,
      salary_max: draft.salaryMax,
      description: draft.description,
      skills: draft.skills.length
        ? draft.skills
        : enrichment.skills.slice(0, 20),
      apply_url: draft.sourceUrl,
      contact: draft.contact,
      published_at: now.toISOString(),
      expires_at: expiresAt.toISOString(),
      category: enrichment.category,
      experience_level: enrichment.experienceLevel,
      trust_score: enrichment.trustScore,
      is_suspicious: enrichment.isSuspicious,
      scam_signals: enrichment.scamSignals,
      enriched_at: now.toISOString(),
      embedding: toPgVector(vector!),
    })
    .select("id")
    .single();
  if (error || !saved) {
    console.warn(
      `[external-offer] save failed code=${error?.code ?? "unknown"}`,
    );
    return {
      status: "invalid",
      message: "L’enregistrement n’a pas marché. Réessaie.",
      fields,
    };
  }
  revalidatePath("/offres/externes");
  redirect(`/offres/${saved.id}?ajoutee=1`);
}

const id = z.uuid();

/** "Masquer" / "Réafficher" an external offer (owner only, by RLS). */
export async function setExternalHidden(form: FormData) {
  const parsed = id.safeParse(form.get("id"));
  const hide = form.get("hide") === "1";
  const s = await session();
  if (!parsed.success || !s) redirect("/offres/externes");
  await s.db
    .from("jobs")
    .update({ owner_hidden_at: hide ? new Date().toISOString() : null })
    .eq("id", parsed.data)
    .eq("owner_id", s.userId);
  revalidatePath("/offres/externes");
  redirect(hide ? "/offres/externes?masquee=1" : `/offres/${parsed.data}`);
}

/** Deletes an external offer for good (owner only, by RLS). */
export async function deleteExternalOffer(form: FormData) {
  const parsed = id.safeParse(form.get("id"));
  const s = await session();
  if (parsed.success && s)
    await s.db
      .from("jobs")
      .delete()
      .eq("id", parsed.data)
      .eq("owner_id", s.userId);
  revalidatePath("/offres/externes");
  redirect("/offres/externes?supprimee=1");
}
