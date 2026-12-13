import { NextResponse, type NextRequest } from "next/server";
import { pdfFileName } from "@/lib/cv/pdf/format";
import { renderCvPdf } from "@/lib/cv/pdf/render";
import { getSharedCv } from "@/lib/cv/shared";

export const runtime = "nodejs";
export const maxDuration = 60;

/** PDF of a CV shared by link, rendered on the fly (nothing stored, nothing logged). */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const shared = await getSharedCv(token);
  if (shared.status !== "ok")
    return NextResponse.redirect(
      new URL(`/cv/${encodeURIComponent(token)}`, request.url),
      303,
    );
  let pdf: Buffer;
  try {
    pdf = await renderCvPdf(shared.profile, shared.template);
  } catch {
    console.warn("[cv-shared] render failed");
    return new NextResponse("PDF indisponible. Réessaie plus tard.", {
      status: 500,
    });
  }
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${pdfFileName(shared.profile.identity.fullName)}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
