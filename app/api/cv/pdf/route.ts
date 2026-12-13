import { NextResponse, type NextRequest } from "next/server";
import { getImprovedCv } from "@/lib/cv/improved";
import { isCvTemplate, pdfFileName } from "@/lib/cv/pdf/format";
import { renderCvPdf } from "@/lib/cv/pdf/render";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const SIGNED_URL_SECONDS = 600; // 10 minutes (CLAUDE.md §7)

const back = (request: NextRequest, error: string) =>
  NextResponse.redirect(
    new URL(`/onboarding/cv-refait?erreur=${error}`, request.url),
    303,
  );

/**
 * Generates (or reuses) the PDF of the user's improved CV in the chosen template,
 * stores it in the private bucket and redirects to a short-lived signed URL.
 */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  if (!supabase) return back(request, "service");
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) {
    return NextResponse.redirect(
      new URL("/connexion?next=/onboarding/cv-refait", request.url),
      303,
    );
  }

  const requested = request.nextUrl.searchParams.get("modele");
  const cv = await getImprovedCv();
  if (!cv) return back(request, "cv");
  const template = isCvTemplate(requested) ? requested : cv.template;

  const path = `${userId}/improved-${cv.id}-${template}.pdf`;
  if (cv.pdfPath !== path) {
    let pdf: Buffer;
    try {
      pdf = await renderCvPdf(cv.profile, template);
    } catch {
      console.warn(`[cv-pdf] render failed template=${template}`);
      return back(request, "pdf");
    }
    const upload = await supabase.storage
      .from("cv")
      .upload(path, pdf, { contentType: "application/pdf", upsert: true });
    if (upload.error) return back(request, "pdf");
    await supabase
      .from("cv_documents")
      .update({ pdf_path: path, template })
      .eq("id", cv.id);
  }

  const { data: signed } = await supabase.storage
    .from("cv")
    .createSignedUrl(path, SIGNED_URL_SECONDS, {
      download: pdfFileName(cv.profile.identity.fullName),
    });
  if (!signed?.signedUrl) return back(request, "pdf");
  return NextResponse.redirect(signed.signedUrl, 303);
}
