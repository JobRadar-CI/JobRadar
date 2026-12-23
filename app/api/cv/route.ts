import { NextResponse, type NextRequest } from "next/server";
import { analysisWithoutCv, analyzeCv } from "@/lib/cv/analyze";
import {
  getCvExtractor,
  isEmptyProfile,
  type CvImage,
} from "@/lib/cv/extractor";
import { cvToText } from "@/lib/cv/rewrite";
import {
  CV_EXTENSION,
  CV_MIME,
  MAX_CV_BYTES,
  sniffCvFile,
} from "@/lib/cv/file-type";
import { readCvText } from "@/lib/cv/read-file";
import { emptyCvProfile } from "@/lib/cv/schema";
import { toJson } from "@/lib/cv/store";
import { checkQuota } from "@/lib/payments/billing";
import { RATE_LIMIT_MESSAGE, withinRateLimit } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 120;

const fail = (status: number, message: string) =>
  NextResponse.json({ error: message }, { status });

/** Receives a CV file, stores it privately, reads it and saves its analysis. */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  if (!supabase) return fail(503, "Le service n’est pas encore ouvert.");
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return fail(401, "Ta session a expiré. Reconnecte-toi.");

  if (!(await withinRateLimit(supabase, "cv_upload"))) {
    return fail(429, RATE_LIMIT_MESSAGE);
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail(400, "Aucun fichier reçu.");
  if (file.size > MAX_CV_BYTES) return fail(413, "Ce fichier dépasse 5 Mo.");
  if (file.size === 0) return fail(400, "Ce fichier est vide.");

  // Free plan: one improved CV in total. Checked before reading a new CV; the existing
  // one can still be edited by hand.
  const { count: improvedCount } = await supabase
    .from("cv_documents")
    .select("id", { count: "exact", head: true })
    .eq("kind", "improved");
  if (improvedCount) {
    const quota = await checkQuota(supabase, "cv_generations", true);
    if (!quota.allowed) {
      return fail(
        402,
        "Ton CV refait gratuit est déjà utilisé. Tu peux toujours modifier ton CV actuel, ou prendre un pass (Profil › Mon abonnement) pour en refaire un nouveau.",
      );
    }
  }

  // Explicit consent before any AI analysis (CLAUDE.md §8).
  const { data: profile } = await supabase
    .from("profiles")
    .select("consent_ai_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (!profile?.consent_ai_at) {
    if (form?.get("consent") !== "on") {
      return fail(403, "Accepte d’abord l’analyse de ton CV par Radar.");
    }
    await supabase
      .from("profiles")
      .update({ consent_ai_at: new Date().toISOString() })
      .eq("user_id", userId);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffCvFile(bytes);
  if (!kind)
    return fail(
      415,
      "Format non accepté. Envoie un PDF, un Word (.docx) ou une photo.",
    );

  const path = `${userId}/original-${Date.now()}.${CV_EXTENSION[kind]}`;
  const upload = await supabase.storage
    .from("cv")
    .upload(path, bytes, { contentType: CV_MIME[kind], upsert: false });
  if (upload.error) return fail(500, "L’envoi a échoué. Réessaie.");

  let text = "";
  let pages: number | null = null;
  try {
    ({ text, pages } = await readCvText(kind, bytes));
  } catch {
    console.warn(`[cv] text extraction failed kind=${kind}`);
  }

  const extractor = getCvExtractor();
  const isPhoto = kind === "jpeg" || kind === "png";
  let readable = text.split(/\s+/).filter(Boolean).length >= 30;
  let analysis;
  let structured = emptyCvProfile();
  if (readable) {
    structured = await extractor.extract({ text });
  } else if ((isPhoto || kind === "pdf") && extractor.readsImages) {
    // A photo or a scanned PDF: read by the model's vision, never by rules.
    const fromPhoto = await extractor.extract({
      text: "",
      image: {
        mediaType: CV_MIME[kind] as CvImage["mediaType"],
        data: Buffer.from(bytes).toString("base64"),
      },
    });
    if (!isEmptyProfile(fromPhoto)) {
      structured = fromPhoto;
      text = cvToText(fromPhoto);
      readable = true;
    }
  }
  if (readable) {
    analysis = analyzeCv({
      profile: structured,
      text,
      pages,
      source: isPhoto ? "image" : kind === "docx" ? "docx" : "pdf",
    });
  } else {
    analysis = {
      ...analysisWithoutCv(),
      source: kind === "pdf" || kind === "docx" ? kind : ("image" as const),
      verdict:
        kind === "jpeg" || kind === "png"
          ? "On ne lit pas encore les photos"
          : "Texte illisible",
      verdictDetail:
        kind === "jpeg" || kind === "png"
          ? "Pas de souci : réponds à 8 questions et Radar construit ton CV. Ta photo est gardée dans ton compte pour plus tard."
          : "Ton fichier ne contient pas de texte lisible (c’est peut-être un scan). Réponds à 8 questions et Radar construit ton CV.",
    };
  }

  const { data, error } = await supabase
    .from("cv_documents")
    .insert({
      user_id: userId,
      kind: "original",
      source_path: path,
      extracted_text: text.slice(0, 100_000) || null,
      structured: toJson(structured),
      score: readable ? analysis.score : null,
      analysis: toJson(analysis),
      analyzed_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error || !data)
    return fail(500, "L’analyse n’a pas pu être enregistrée. Réessaie.");

  console.info(
    `[cv] analysed kind=${kind} readable=${readable} extractor=${extractor.name}`,
  );
  return NextResponse.json({ id: data.id });
}
