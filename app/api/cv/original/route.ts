import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/** Opens the file the user uploaded (PDF, Word or photo) through a 10-minute signed URL. */
export async function GET(request: NextRequest) {
  const back = () =>
    NextResponse.redirect(
      new URL("/profil/cv?erreur=version", request.url),
      303,
    );
  const id = z.uuid().safeParse(request.nextUrl.searchParams.get("id"));
  if (!id.success) return back();
  const supabase = await createClient();
  if (!supabase) return back();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub)
    return NextResponse.redirect(
      new URL("/connexion?next=/profil/cv", request.url),
      303,
    );
  // RLS: only the user's own document is visible.
  const { data } = await supabase
    .from("cv_documents")
    .select("source_path")
    .eq("id", id.data)
    .eq("kind", "original")
    .maybeSingle();
  if (!data?.source_path) return back();
  const { data: signed } = await supabase.storage
    .from("cv")
    .createSignedUrl(data.source_path, 600);
  if (!signed?.signedUrl) return back();
  return NextResponse.redirect(signed.signedUrl, 303);
}
