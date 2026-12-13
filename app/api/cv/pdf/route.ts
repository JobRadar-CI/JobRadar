import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getImprovedCv } from "@/lib/cv/improved";
import {
  isCvTemplate,
  isPremiumTemplate,
  pdfFileName,
  type CvTemplate,
} from "@/lib/cv/pdf/format";
import { renderCvPdf } from "@/lib/cv/pdf/render";
import { cvProfileSchema, type CvProfile } from "@/lib/cv/schema";
import { getBilling } from "@/lib/payments/billing";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const SIGNED_URL_SECONDS = 600; // 10 minutes (CLAUDE.md §7)

type Source = {
  docId: string;
  profile: CvProfile;
  template: CvTemplate;
  pdfPath: string | null;
  prefix: "improved" | "tailored";
};

/**
 * Generates (or reuses) the PDF of the user's improved CV, or of the CV tailored to
 * one of their applications (`?candidature=`), stores it in the private bucket and
 * redirects to a short-lived signed URL.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const applicationId = params.get("candidature");
  // A tailored CV opened from the "Mon CV" space.
  const documentId = params.get("document");
  const home = applicationId
    ? `/candidatures/${encodeURIComponent(applicationId)}/preparer`
    : documentId || params.get("depuis") === "cv"
      ? "/profil/cv"
      : "/onboarding/cv-refait";
  const back = (error: string) =>
    NextResponse.redirect(new URL(`${home}?erreur=${error}`, request.url), 303);

  const supabase = await createClient();
  if (!supabase) return back("service");
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) {
    return NextResponse.redirect(
      new URL(`/connexion?next=${home}`, request.url),
      303,
    );
  }

  let source: Source | null = null;
  if (documentId) {
    if (!z.uuid().safeParse(documentId).success) return back("cv");
    const { data: doc } = await supabase
      .from("cv_documents")
      .select("id, structured, template, pdf_path")
      .eq("id", documentId)
      .eq("kind", "tailored")
      .maybeSingle();
    const profile = cvProfileSchema.safeParse(doc?.structured);
    if (!doc || !profile.success) return back("cv");
    source = {
      docId: doc.id,
      profile: profile.data,
      template: isCvTemplate(doc.template) ? doc.template : "clair",
      pdfPath: doc.pdf_path,
      prefix: "tailored",
    };
  } else if (applicationId) {
    if (!z.uuid().safeParse(applicationId).success) return back("cv");
    // RLS: only the user's own application and CV are visible.
    const { data: app } = await supabase
      .from("applications")
      .select("cv_document_id")
      .eq("id", applicationId)
      .maybeSingle();
    if (!app?.cv_document_id) return back("cv");
    const { data: doc } = await supabase
      .from("cv_documents")
      .select("id, structured, template, pdf_path")
      .eq("id", app.cv_document_id)
      .eq("kind", "tailored")
      .maybeSingle();
    const profile = cvProfileSchema.safeParse(doc?.structured);
    if (!doc || !profile.success) return back("cv");
    source = {
      docId: doc.id,
      profile: profile.data,
      template: isCvTemplate(doc.template) ? doc.template : "clair",
      pdfPath: doc.pdf_path,
      prefix: "tailored",
    };
  } else {
    const cv = await getImprovedCv();
    if (!cv) return back("cv");
    source = {
      docId: cv.id,
      profile: cv.profile,
      template: cv.template,
      pdfPath: cv.pdfPath,
      prefix: "improved",
    };
  }

  const requested = params.get("modele");
  let template = isCvTemplate(requested) ? requested : source.template;
  // Premium templates need a running pass; otherwise the sober template is used.
  if (isPremiumTemplate(template)) {
    const billing = await getBilling(supabase, userId);
    if (billing.plan === "free") template = "clair";
  }
  const path = `${userId}/${source.prefix}-${source.docId}-${template}.pdf`;
  if (source.pdfPath !== path) {
    let pdf: Buffer;
    try {
      pdf = await renderCvPdf(source.profile, template);
    } catch {
      console.warn(`[cv-pdf] render failed template=${template}`);
      return back("pdf");
    }
    const upload = await supabase.storage
      .from("cv")
      .upload(path, pdf, { contentType: "application/pdf", upsert: true });
    if (upload.error) return back("pdf");
    await supabase
      .from("cv_documents")
      .update({ pdf_path: path, template })
      .eq("id", source.docId);
  }

  const { data: signed } = await supabase.storage
    .from("cv")
    .createSignedUrl(path, SIGNED_URL_SECONDS, {
      download: pdfFileName(source.profile.identity.fullName),
    });
  if (!signed?.signedUrl) return back("pdf");
  return NextResponse.redirect(signed.signedUrl, 303);
}
