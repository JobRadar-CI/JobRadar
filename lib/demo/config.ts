/**
 * Shared demo account ("Visiter en démo"). Enabled only when its password is set on
 * the server (DEMO_ACCOUNT_PASSWORD, 16+ characters). The password never reaches the
 * browser: the server signs the visitor in.
 */
export const DEMO_DEFAULT_EMAIL = "visite@jobradar-demo.test";

export function demoAccount(
  env: Record<string, string | undefined> = process.env,
): { email: string; password: string } | null {
  const password = env.DEMO_ACCOUNT_PASSWORD?.trim();
  if (!password || password.length < 16) return null;
  const email = env.DEMO_ACCOUNT_EMAIL?.trim() || DEMO_DEFAULT_EMAIL;
  return { email, password };
}

export const DEMO_NOTICE =
  "Mode démo : compte partagé avec d’autres visiteurs, données fictives, remis à zéro chaque nuit. N’y mets aucune vraie information.";

export const DEMO_BLOCKED =
  "Pas disponible en mode démo. Crée ton propre compte pour utiliser cette fonction.";

/** Is this signed-in e-mail the shared demo account? (read from the session, no query) */
export function isDemoEmail(
  email: unknown,
  env: Record<string, string | undefined> = process.env,
): boolean {
  const account = demoAccount(env);
  return (
    !!account &&
    typeof email === "string" &&
    email.toLowerCase() === account.email.toLowerCase()
  );
}

/** M5 · Shared recruiter demo ("Visiter l’espace recruteur en démo"), same password. */
export const DEMO_RECRUITER_DEFAULT_EMAIL = "recrutement@jobradar-demo.test";

export function demoRecruiterAccount(
  env: Record<string, string | undefined> = process.env,
): { email: string; password: string } | null {
  const account = demoAccount(env);
  if (!account) return null;
  const email =
    env.DEMO_RECRUITER_EMAIL?.trim() || DEMO_RECRUITER_DEFAULT_EMAIL;
  return { email, password: account.password };
}

export const DEMO_RECRUITER_NOTICE =
  "Démo recruteur : entreprise et candidats fictifs, partagés avec d’autres visiteurs, remis à zéro chaque nuit.";
