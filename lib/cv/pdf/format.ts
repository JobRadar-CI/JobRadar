import type { CvExperience } from "../schema";

const SHORT_MONTHS = [
  "janv.",
  "févr.",
  "mars",
  "avr.",
  "mai",
  "juin",
  "juil.",
  "août",
  "sept.",
  "oct.",
  "nov.",
  "déc.",
];

/** "2021-03" → "mars 2021"; "2019" → "2019". */
export function formatYearMonth(ym: string): string {
  const [year, month] = ym.split("-");
  return month ? `${SHORT_MONTHS[Number(month) - 1]} ${year}` : year!;
}

/** "mars 2021 – aujourd'hui". */
export function formatPeriod(
  job: Pick<CvExperience, "start" | "end" | "current">,
): string {
  if (!job.start) return "";
  const end =
    job.current || !job.end ? "aujourd’hui" : formatYearMonth(job.end);
  return `${formatYearMonth(job.start)} – ${end}`;
}

/** "+2250708123456" → "+225 07 08 12 34 56"; other numbers are left as written. */
export function formatPhone(phone: string): string {
  const m = phone
    .replace(/\s/g, "")
    .match(/^\+225(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/);
  return m ? `+225 ${m.slice(1).join(" ")}` : phone;
}

/** "Aya Koné" → "CV-Aya-Kone.pdf" (ASCII only, safe in a download header). */
export function pdfFileName(fullName: string | null): string {
  const slug = (fullName ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug ? `CV-${slug}.pdf` : "CV-JobRadar.pdf";
}

// Templates moved to lib/cv/templates (20 templates, M3 CV builder).
export {
  CV_TEMPLATES,
  getTemplate,
  isCvTemplate,
  type CvTemplate,
} from "../templates/manifest";
