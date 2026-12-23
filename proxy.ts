import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

/** Areas that require a signed-in user (CLAUDE.md §8). */
const PROTECTED = [
  "/accueil",
  "/offres",
  "/candidatures",
  "/profil",
  "/radar",
  "/notifications",
  "/onboarding",
  "/admin",
  "/recrutement",
  // CV builder (shared CVs under /cv/[token] stay public).
  "/cv/editer",
];
const AUTH_PAGES = ["/connexion", "/inscription"];

const matches = (path: string, prefixes: string[]) =>
  prefixes.some((p) => path === p || path.startsWith(`${p}/`));

/** Refreshes the Supabase session on every navigation and guards the signed-in area. */
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  let response = NextResponse.next({ request });
  const env = getSupabaseEnv();

  let signedIn = false;
  if (env) {
    const supabase = createServerClient(env.url, env.key, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers ?? {}).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    });
    const { data } = await supabase.auth.getClaims();
    signedIn = Boolean(data?.claims?.sub);
  }

  const redirect = (pathname: string, next?: string) => {
    const url = request.nextUrl.clone();
    url.pathname = pathname;
    url.search = next ? `?next=${encodeURIComponent(next)}` : "";
    const res = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  };

  if (!signedIn && matches(path, ["/admin"]))
    return redirect("/admin-connexion", path);
  if (!signedIn && matches(path, PROTECTED))
    return redirect("/connexion", path);
  if (signedIn && matches(path, AUTH_PAGES)) return redirect("/accueil");
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|manifest.webmanifest|sw.js|api/version|brand/|demo/|.*\\.(?:png|jpg|jpeg|svg|webp|ico|css|js|txt)$).*)",
  ],
};
