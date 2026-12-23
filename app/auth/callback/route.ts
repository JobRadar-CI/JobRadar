import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { justConfirmed, welcomeNext } from "@/lib/auth/welcome";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/validation/auth";

/** Landing point of the e-mail sign-in link (PKCE code or token hash). */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  // Keep the exact host the browser used, so the session cookies stay on it.
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto =
    request.headers.get("x-forwarded-proto") ??
    request.nextUrl.protocol.replace(":", "");
  const origin = host ? `${proto}://${host}` : request.nextUrl.origin;
  const next = safeNextPath(searchParams.get("next"));
  const supabase = await createClient();

  if (supabase) {
    const code = searchParams.get("code");
    const tokenHash = searchParams.get("token_hash");
    const type = searchParams.get("type") as EmailOtpType | null;
    const { data, error } = code
      ? await supabase.auth.exchangeCodeForSession(code)
      : tokenHash && type
        ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
        : { data: { user: null }, error: new Error("missing code") };
    if (!error) {
      const destination = justConfirmed(data.user?.email_confirmed_at)
        ? `/bienvenue?next=${encodeURIComponent(welcomeNext(next))}`
        : next;
      return NextResponse.redirect(new URL(destination, origin));
    }
  }
  return NextResponse.redirect(new URL("/connexion?erreur=lien", origin));
}
