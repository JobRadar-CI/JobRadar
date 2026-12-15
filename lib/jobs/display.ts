import { normalize as fold } from "@/lib/cv/parse-text";

/** "Lagune Logistique" → "LL"; "Ébène Telecom" → "ÉT"; no company → "?". */
export function companyInitials(company: string | null): string {
  if (!company) return "?";
  const words = company
    .replace(/[^\p{L}\p{N}\s'’-]/gu, " ")
    .split(/[\s'’-]+/)
    .filter(
      (w) => w.length > 1 && !/^(de|du|des|la|le|les|et|d|l|sa|sarl)$/i.test(w),
    );
  const letters = (
    words.length >= 2 ? [words[0]!, words[1]!] : [words[0] ?? company]
  ).map((w) => w.charAt(0).toUpperCase());
  return letters.join("").slice(0, 2) || "?";
}

/** Stable, AA-contrast background for the company badge (white text). */
const BADGE_COLORS = [
  "#2F6B4F",
  "#1E4FB8",
  "#8A4B12",
  "#6A2C91",
  "#0E6E78",
  "#9B2C3B",
  "#3D4B8F",
  "#5B5F1E",
];
export function companyColor(company: string | null): string {
  if (!company) return "#8A9099";
  let h = 0;
  for (const c of fold(company)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return BADGE_COLORS[h % BADGE_COLORS.length]!;
}

const fcfa = (n: number) =>
  `${n.toLocaleString("fr-FR").replace(/\p{Zs}/gu, " ")}`;

/** True when the offer states a salary (never guessed). */
export const hasSalary = (min: number | null, max: number | null) =>
  Boolean(min || max);

/** "450 000 – 600 000 FCFA", "300 000 FCFA", "Salaire non précisé". */
export function salaryLabel(min: number | null, max: number | null): string {
  if (!min && !max) return "Salaire non précisé";
  if (min && max && min !== max) return `${fcfa(min)} – ${fcfa(max)} FCFA`;
  return `${fcfa((max ?? min)!)} FCFA`;
}

/** "il y a 2 h", "hier", "il y a 3 j", "il y a 2 sem.". */
export function publishedLabel(
  publishedAt: string | null,
  now = new Date(),
): string | null {
  if (!publishedAt) return null;
  const minutes = Math.max(
    0,
    (now.getTime() - new Date(publishedAt).getTime()) / 60_000,
  );
  if (minutes < 60) return "il y a moins d’1 h";
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "hier";
  if (days < 14) return `il y a ${days} j`;
  return `il y a ${Math.floor(days / 7)} sem.`;
}

/** "Abidjan · Yopougon" → "Yopougon"; other cities unchanged. */
export function shortCity(city: string | null): string | null {
  if (!city) return null;
  return city.includes("·") ? city.split("·")[1]!.trim() : city;
}
