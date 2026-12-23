/** The period of the dashboard, from the address. Days are UTC = Ivorian time. */
export const PERIODS = [
  { key: "aujourdhui", label: "Aujourd’hui" },
  { key: "hier", label: "Hier" },
  { key: "7j", label: "7 jours" },
  { key: "30j", label: "30 jours" },
] as const;

export type Period = {
  key: (typeof PERIODS)[number]["key"] | "perso";
  from: string;
  to: string;
};

const DAY = 86_400_000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const valid = (v: unknown): v is string =>
  typeof v === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  !Number.isNaN(Date.parse(v)) &&
  iso(Date.parse(v)) === v;

export function resolvePeriod(
  params: { periode?: string; du?: string; au?: string },
  now = Date.now(),
): Period {
  const today = iso(now);
  const ago = (days: number) => iso(now - days * DAY);
  if (params.periode === "perso" && valid(params.du) && valid(params.au)) {
    let [from, to] = [params.du, params.au].sort() as [string, string];
    if (to > today) to = today;
    if (from > to) from = to;
    // One year at most, as the database function accepts.
    const oldest = iso(Date.parse(to) - 365 * DAY);
    return { key: "perso", from: from < oldest ? oldest : from, to };
  }
  if (params.periode === "aujourdhui")
    return { key: "aujourdhui", from: today, to: today };
  if (params.periode === "hier")
    return { key: "hier", from: ago(1), to: ago(1) };
  if (params.periode === "7j") return { key: "7j", from: ago(6), to: today };
  return { key: "30j", from: ago(29), to: today };
}

/** « +25 % » against the period before; null when there is nothing to compare with. */
export function trend(current: number, previous: number): number | null {
  if (!previous) return null;
  return Math.round(((current - previous) / previous) * 100);
}
