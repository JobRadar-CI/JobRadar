/**
 * Server error reporting (CLAUDE.md §17, lot 10). For now: one structured log line per
 * error, readable in the Vercel logs, with personal data removed. Sentry will plug in
 * here once its account and DSN are approved (SENTRY_DSN), without touching callers.
 */
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const PHONE = /(\+?225[\s.]?)?\b0?\d(?:[\s.]?\d{2}){4}\b/g;
const TOKEN =
  /\b(eyJ[\w-]+\.[\w-]+\.[\w-]+|sb_(secret|publishable)_[\w-]+|Bearer\s+\S+)/g;
const UUID =
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;

/** Removes e-mails, phone numbers, tokens and ids, and keeps the text short. */
export function scrub(text: string, max = 300): string {
  return text
    .replace(TOKEN, "[jeton]")
    .replace(EMAIL, "[email]")
    .replace(UUID, "[id]")
    .replace(PHONE, "[tel]")
    .slice(0, max);
}

export type ErrorReport = {
  where: string;
  name: string;
  message: string;
  digest?: string;
};

export function buildReport(error: unknown, where: string): ErrorReport {
  const e = error instanceof Error ? error : new Error(String(error));
  return {
    where: scrub(where.split("?")[0] ?? where, 120),
    name: e.name,
    message: scrub(e.message),
    digest: (e as { digest?: string }).digest,
  };
}

export function reportError(error: unknown, where: string) {
  console.error(`[error] ${JSON.stringify(buildReport(error, where))}`);
}
