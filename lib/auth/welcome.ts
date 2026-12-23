const JUST_NOW_MS = 5 * 60_000;

/** Whether this link is the one that has just confirmed a new account. */
export function justConfirmed(
  confirmedAt: string | null | undefined,
  now = Date.now(),
): boolean {
  if (!confirmedAt) return false;
  const age = now - Date.parse(confirmedAt);
  return age >= -60_000 && age < JUST_NOW_MS;
}

/** Where the thank-you page leads: a new candidate starts on the dashboard. */
export function welcomeNext(next: string): string {
  return next === "/onboarding/cv" ? "/accueil" : next;
}
