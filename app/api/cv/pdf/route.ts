import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getImprovedCv, lookOf } from "@/lib/cv/improved";
import { isCvTemplate, pdfFileName } from "@/lib/cv/pdf/format";
import { renderCvPdf } from "@/lib/cv/pdf/render";
import { cvProfileSchema, type CvProfile } from "@/lib/cv/schema";
import { allowedTemplate, getCatalog } from "@/lib/cv/templates/catalog";
import { parseLookParam, type CvLook } from "@/lib/cv/templates/input";
import { getTemplate } from "@/lib/cv/templates/manifest";
import { parseStyle } from "@/lib/cv/templates/style";
import { getBilling } from "@/lib/payments/billing";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const SIGNED_URL_SECONDS = 600; // 10 minutes (CLAUDE.md §7)
const LOOK_COLUMNS =
  "id, structured, pdf_path, template, style, section_order, hidden_sections";

type Source = {
  docId: string;
  profile: CvProfile;
  look: CvLook;
  pdfPath: string | null;
  prefix: "improved" | "tailored";
};

/**
 * Generates (or reuses) the PDF of the user's improved CV, or of the CV tailored to
 * one of their applications (`?candidature=`), with its template and style (M3 CV
 * builder), stores it in the private bucket and redirects to a short-lived signed URL.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const applicationId = params.get("candidature");
  // A tailored CV opened from the "Mon CV" space.
  const documentId = params.get("document");
  const from = params.get("depuis");
  const home = applicationId
    ? `/candidatures/${encodeURIComponent(applicationId)}/preparer`
    : from === "editeur"
      ? "/cv/editer"
      : documentId || from === "cv"
        ? "/profil/cv"
        : "/onboarding/cv-refait";
  const back = (error: string) =>
    NextResponse.redirect(
      new URL(
        `${home}${home.includes("?") ? "&" : "?"}erreur=${error}`,
        request.url,
      ),
      303,
    );

  const supabase = await createClient();
  if (!supabase) return back("service");
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) {
    return NextResponse.redirect(
      new URL(`/connexion?next=${encodeURIComponent(home)}`, request.url),
      303,
    );
  }

  let source: Source | null = null;
  if (documentId || applicationId) {
    let id = documentId;
    if (applicationId) {
      if (!z.uuid().safeParse(applicationId).success) return back("cv");
      // RLS: only the user's own application and CV are visible.
      const { data: app } = await supabase
        .from("applications")
        .select("cv_document_id")
        .eq("id", applicationId)
        .maybeSingle();
      id = app?.cv_document_id ?? null;
    }
    if (!id || !z.uuid().safeParse(id).success) return back("cv");
    const { data: doc } = await supabase
      .from("cv_documents")
      .select(LOOK_COLUMNS)
      .eq("id", id)
      .eq("kind", "tailored")
      .maybeSingle();
    const profile = cvProfileSchema.safeParse(doc?.structured);
    if (!doc || !profile.success) return back("cv");
    source = {
      docId: doc.id,
      profile: profile.data,
      look: lookOf(doc),
      pdfPath: doc.pdf_path,
      prefix: "tailored",
    };
  } else {
    const cv = await getImprovedCv();
    if (!cv) return back("cv");
    source = {
      docId: cv.id,
      profile: cv.profile,
      look: cv.look,
      pdfPath: cv.pdfPath,
      prefix: "improved",
    };
  }

  // The editor sends its current look (unsaved changes, demo account).
  const look: CvLook = {
    ...source.look,
    ...parseLookParam(params.get("look")),
  };
  const requested = params.get("modele");
  if (isCvTemplate(requested)) look.template = requested;
  // Pass templates need a running pass; rights come from the cv_templates table.
  const [catalog, billing] = await Promise.all([
    getCatalog(supabase),
    getBilling(supabase, userId),
  ]);
  look.template = allowedTemplate(catalog, look.template, billing.plan);

  // Profile photo, only for templates with a photo and when the user asked for it.
  let photo: Buffer | null = null;
  let photoPath: string | null = null;
  if (parseStyle(look.style).photo && getTemplate(look.template).photo) {
    const { data: account } = await supabase
      .from("profiles")
      .select("avatar_path")
      .eq("user_id", userId)
      .maybeSingle();
    photoPath = account?.avatar_path ?? null;
    if (photoPath) {
      const { data: file } = await supabase.storage
        .from("cv")
        .download(photoPath);
      photo = file ? Buffer.from(await file.arrayBuffer()) : null;
    }
  }

  const fingerprint = createHash("sha256")
    .update(JSON.stringify([look, photoPath]))
    .digest("base64url")
    .slice(0, 12);
  const path = `${userId}/${source.prefix}-${source.docId}-${look.template}-${fingerprint}.pdf`;
  if (source.pdfPath !== path) {
    let pdf: Buffer;
    try {
      pdf = await renderCvPdf(source.profile, look, photo);
    } catch {
      console.warn(`[cv-pdf] render failed template=${look.template}`);
      return back("pdf");
    }
    const upload = await supabase.storage
      .from("cv")
      .upload(path, pdf, { contentType: "application/pdf", upsert: true });
    // The shared demo account stores no file: its PDF is sent directly.
    if (upload.error)
      return new NextResponse(new Uint8Array(pdf), {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${pdfFileName(source.profile.identity.fullName)}"`,
          "Cache-Control": "private, no-store",
        },
      });
    const old = source.pdfPath;
    await supabase
      .from("cv_documents")
      .update({ pdf_path: path })
      .eq("id", source.docId);
    // One stored PDF per CV: the previous one is removed.
    if (old && old.startsWith(`${userId}/`) && old !== path)
      await supabase.storage.from("cv").remove([old]);
  }

  const { data: signed } = await supabase.storage
    .from("cv")
    .createSignedUrl(path, SIGNED_URL_SECONDS, {
      download: pdfFileName(source.profile.identity.fullName),
    });
  if (!signed?.signedUrl) return back("pdf");
  return NextResponse.redirect(signed.signedUrl, 303);
}

/**
 * CV builder download (M3): renders exactly what the editor shows (content and look,
 * sent by the form), for the signed-in user's own improved CV. Nothing is stored, so it
 * also works on the demo account. Pass templates are still checked.
 */
export async function POST(request: NextRequest) {
  const back = (error: string) =>
    NextResponse.redirect(
      new URL(`/cv/editer?erreur=${error}`, request.url),
      303,
    );
  const supabase = await createClient();
  if (!supabase) return back("service");
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId)
    return NextResponse.redirect(
      new URL("/connexion?next=%2Fcv%2Fediter", request.url),
      303,
    );

  const form = await request.formData().catch(() => null);
  const rawContent = form?.get("content");
  const rawLook = form?.get("look");
  if (typeof rawContent !== "string" || rawContent.length > 100_000)
    return back("cv");
  let content: CvProfile;
  try {
    const parsed = cvProfileSchema.safeParse(JSON.parse(rawContent));
    if (!parsed.success) return back("cv");
    content = parsed.data;
  } catch {
    return back("cv");
  }
  // Only a user who has a CV here can render one (RLS: their own document).
  const cv = await getImprovedCv();
  if (!cv) return back("cv");

  const look: CvLook = {
    ...cv.look,
    ...parseLookParam(typeof rawLook === "string" ? rawLook : null),
  };
  const [catalog, billing] = await Promise.all([
    getCatalog(supabase),
    getBilling(supabase, userId),
  ]);
  look.template = allowedTemplate(catalog, look.template, billing.plan);

  let photo: Buffer | null = null;
  if (parseStyle(look.style).photo && getTemplate(look.template).photo) {
    const { data: account } = await supabase
      .from("profiles")
      .select("avatar_path")
      .eq("user_id", userId)
      .maybeSingle();
    if (account?.avatar_path) {
      const { data: file } = await supabase.storage
        .from("cv")
        .download(account.avatar_path);
      photo = file ? Buffer.from(await file.arrayBuffer()) : null;
    }
  }

  let pdf: Buffer;
  try {
    pdf = await renderCvPdf(content, look, photo);
  } catch {
    console.warn(`[cv-pdf] builder render failed template=${look.template}`);
    return back("pdf");
  }
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${pdfFileName(content.identity.fullName)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
