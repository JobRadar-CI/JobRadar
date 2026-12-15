import { CONTRACT_TYPES } from "@/lib/jobs/types";
import type { ExternalDraft } from "./extract";

/** Name of the job_sources row of private offers (migration 20261226000000). */
export const USER_SHARED_SOURCE = "Offres ajoutées par les utilisateurs";

/** A link alone (with or without "https://") or a pasted announcement. */
export function sourceKind(
  raw: string,
): { type: "url"; url: string } | { type: "text" } {
  const t = raw.trim();
  if (/\s/.test(t)) return { type: "text" };
  if (/^https?:\/\//i.test(t)) return { type: "url", url: t };
  if (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(t))
    return { type: "url", url: `https://${t}` };
  return { type: "text" };
}

const text = (v: FormDataEntryValue | null, max: number) => {
  const s = String(v ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
  return s || null;
};

/** "350 000", "350.000 FCFA", "350k" → 350000; empty → null; anything else → NaN. */
export function amount(v: FormDataEntryValue | null): number | null {
  const s = String(v ?? "")
    .toLowerCase()
    .replace(/fcfa|f cfa|f\b|\s|\./g, "");
  if (!s) return null;
  const k = s.match(/^(\d+(?:,\d+)?)k$/);
  if (k) return Math.round(Number(k[1]!.replace(",", ".")) * 1000);
  return /^\d+$/.test(s) ? Number(s) : Number.NaN;
}

/** The checked fields of step 2, before validation. */
export function readDraftForm(form: FormData): {
  draft: ExternalDraft;
  error: string | null;
} {
  const contract = String(form.get("contractType") ?? "");
  let salaryMin = amount(form.get("salaryMin"));
  let salaryMax = amount(form.get("salaryMax"));
  let error: string | null = null;
  if (Number.isNaN(salaryMin) || Number.isNaN(salaryMax)) {
    error = "Écris le salaire en chiffres, par exemple 250 000.";
    salaryMin = null;
    salaryMax = null;
  } else if (salaryMin && salaryMax && salaryMin > salaryMax) {
    [salaryMin, salaryMax] = [salaryMax, salaryMin];
  }
  const url = text(form.get("sourceUrl"), 2000);
  return {
    error,
    draft: {
      title: text(form.get("title"), 200) ?? "",
      company: text(form.get("company"), 200),
      city: text(form.get("city"), 120),
      contractType: (CONTRACT_TYPES as readonly string[]).includes(contract)
        ? (contract as ExternalDraft["contractType"])
        : null,
      salaryMin,
      salaryMax,
      skills: String(form.get("skills") ?? "")
        .split(/[,;\n]/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 20),
      deadline: text(form.get("deadline"), 10),
      contact: text(form.get("contact"), 300),
      description:
        String(form.get("description") ?? "")
          .trim()
          .slice(0, 8_000) || null,
      sourceUrl: url && /^https?:\/\//i.test(url) ? url : null,
    },
  };
}
