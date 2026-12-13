/** Date helpers for French CVs ("janv. 2020 – présent", "03/2018 - 06/2021", "2019 à 2023"). */

const MONTHS: Array<[RegExp, number]> = [
  [/^janv?/, 1],
  [/^f[eé]v/, 2],
  [/^mars/, 3],
  [/^avr/, 4],
  [/^mai/, 5],
  [/^juin/, 6],
  [/^juil/, 7],
  [/^ao[uû]/, 8],
  [/^sep/, 9],
  [/^oct/, 10],
  [/^nov/, 11],
  [/^d[eé]c/, 12],
];

const MONTH_WORD =
  "(?:janv(?:ier)?|f[eé]v(?:r(?:ier)?)?|mars|avr(?:il)?|mai|juin|juil(?:let)?|ao[uû]t?|sept?(?:embre)?|oct(?:obre)?|nov(?:embre)?|d[eé]c(?:embre)?)\\.?";
const POINT = `(?:${MONTH_WORD}\\s+\\d{4}|\\d{1,2}[/.-]\\d{4}|\\d{4})`;
const PRESENT =
  "(?:pr[eé]sent|aujourd['’]hui|en cours|actuel(?:lement)?|ce jour|now|current)";
const SEP = "\\s*(?:[-–—]|à|au|a|to|jusqu['’]?(?:à|a)?)\\s*";

/** Matches "start – end" ranges and a lone "depuis <date>". */
export const DATE_RANGE = new RegExp(
  `(?:depuis\\s+(${POINT}))|(?:(?:de\\s+)?(${POINT})${SEP}(${POINT}|${PRESENT}))`,
  "i",
);

export const PRESENT_RE = new RegExp(`^${PRESENT}$`, "i");

/** "mars 2021" → "2021-03"; "03/2018" → "2018-03"; "2019" → "2019". */
export function toYearMonth(raw: string): string | null {
  const s = raw.trim().toLowerCase();
  const numeric = s.match(/^(\d{1,2})[/.-](\d{4})$/);
  if (numeric) {
    const month = Number(numeric[1]);
    if (month < 1 || month > 12) return numeric[2]!;
    return `${numeric[2]}-${String(month).padStart(2, "0")}`;
  }
  const worded = s.match(/^([a-zéû]+)\.?\s+(\d{4})$/);
  if (worded) {
    const month = MONTHS.find(([re]) => re.test(worded[1]!))?.[1];
    return month
      ? `${worded[2]}-${String(month).padStart(2, "0")}`
      : worded[2]!;
  }
  return /^\d{4}$/.test(s) ? s : null;
}

export type ParsedRange = {
  start: string | null;
  end: string | null;
  current: boolean;
  match: string;
};

export function parseDateRange(line: string): ParsedRange | null {
  const m = line.match(DATE_RANGE);
  if (!m) return null;
  if (m[1])
    return { start: toYearMonth(m[1]), end: null, current: true, match: m[0] };
  const endRaw = m[3]!;
  const current = PRESENT_RE.test(endRaw.trim());
  const start = toYearMonth(m[2]!);
  const end = current ? null : toYearMonth(endRaw);
  if (!start || (!current && !end)) return null;
  const year = (ym: string) => Number(ym.slice(0, 4));
  const plausible = (ym: string) => year(ym) >= 1960 && year(ym) <= 2100;
  if (!plausible(start) || (end && !plausible(end))) return null;
  if (end && monthIndex(end, "end") < monthIndex(start, "start")) return null;
  return { start, end, current, match: m[0] };
}

/** Months since year 0, for arithmetic. A bare year counts as January (start) or December (end). */
export function monthIndex(ym: string, edge: "start" | "end"): number {
  const [y, m] = ym.split("-");
  const month = m ? Number(m) : edge === "start" ? 1 : 12;
  return Number(y) * 12 + (month - 1);
}

export function nowYearMonth(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

const MONTH_NAMES = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

/** 24255 → "avril 2021". */
export function formatMonthIndex(index: number): string {
  return `${MONTH_NAMES[index % 12]} ${Math.floor(index / 12)}`;
}

/** 24255 → "2021-04". */
export function fromMonthIndex(index: number): string {
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
}
