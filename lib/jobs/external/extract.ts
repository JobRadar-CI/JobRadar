import { z } from "zod";
import { IVORIAN_CITIES, normalize as fold } from "@/lib/cv/parse-text";
import { detectSkills } from "@/lib/jobs/enrich";
import {
  ABIDJAN_COMMUNES,
  cleanText,
  cleanTitle,
  normalizeCity,
  normalizeContract,
  parseSalaryFcfa,
} from "@/lib/jobs/normalize";
import { CONTRACT_TYPES } from "@/lib/jobs/types";
import type { PageFields } from "./page";

/**
 * Reads the fields of an offer pasted by the user. Nothing is invented: a field the
 * announcement does not state stays empty, and the user corrects everything before
 * saving. The announcement is untrusted data, never an instruction.
 *
 * This rule-based extractor is the free default adapter. A model adapter
 * (`AI_MODEL_FAST`, structured outputs, the text passed as a quoted data block)
 * can take over behind `OfferExtractor` once approved (docs/PROGRESS.md).
 */

export const externalDraftSchema = z.object({
  title: z.string().trim().min(2, "Indique le poste.").max(200),
  company: z.string().trim().max(200).nullable(),
  city: z.string().trim().max(120).nullable(),
  contractType: z.enum(CONTRACT_TYPES).nullable(),
  salaryMin: z.number().int().min(0).max(100_000_000).nullable(),
  salaryMax: z.number().int().min(0).max(100_000_000).nullable(),
  skills: z.array(z.string().trim().min(1).max(80)).max(20),
  /** Date limite, YYYY-MM-DD. */
  deadline: z.iso.date().nullable(),
  contact: z.string().trim().max(300).nullable(),
  description: z.string().trim().max(8_000).nullable(),
  sourceUrl: z.url().max(2000).nullable(),
});
export type ExternalDraft = z.infer<typeof externalDraftSchema>;

export interface OfferExtractor {
  name: string;
  extract(input: {
    text: string;
    fields?: PageFields;
    sourceUrl?: string | null;
  }): Promise<ExternalDraft>;
}

const MONTHS: Record<string, number> = {
  janvier: 1,
  fevrier: 2,
  mars: 3,
  avril: 4,
  mai: 5,
  juin: 6,
  juillet: 7,
  aout: 8,
  septembre: 9,
  octobre: 10,
  novembre: 11,
  decembre: 12,
};

const iso = (y: number, m: number, d: number): string | null => {
  if (y < 100) y += 2000;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (
    date.getUTCFullYear() !== y ||
    date.getUTCMonth() !== m - 1 ||
    date.getUTCDate() !== d ||
    y < 2020 ||
    y > 2100
  )
    return null;
  return date.toISOString().slice(0, 10);
};

/** "Date limite : 15/01/2027", "au plus tard le 3 février 2027" → "2027-01-15". */
export function findDeadline(text: string): string | null {
  const n = fold(text);
  const near =
    /(date limite|au plus tard|avant le|jusqu.?au|deadline|cloture|depot des (dossiers|candidatures))[^\n]{0,60}/g;
  for (const [chunk] of n.matchAll(near)) {
    const num = chunk.match(
      /(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{2,4})/,
    );
    if (num) {
      const d = iso(Number(num[3]), Number(num[2]), Number(num[1]));
      if (d) return d;
    }
    const words = chunk.match(
      /(\d{1,2})(?:er)?\s+(janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)\s+(\d{4})/,
    );
    if (words) {
      const d = iso(Number(words[3]), MONTHS[words[2]!]!, Number(words[1]));
      if (d) return d;
    }
  }
  return null;
}

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const PHONE = /(?:\+?225[\s.]?)?\b0[1-9](?:[\s.]?\d{2}){4}\b/g;
const WA_LINK = /https?:\/\/(?:wa\.me|chat\.whatsapp\.com)\/[\w/+-]+/gi;

export function findContact(text: string): string | null {
  const found = [
    ...(text.match(EMAIL) ?? []),
    ...(text.match(PHONE) ?? []).map((p) => p.replace(/\s+/g, " ").trim()),
    ...(text.match(WA_LINK) ?? []),
  ];
  const unique = [...new Set(found)].slice(0, 4);
  return unique.length ? unique.join(" · ").slice(0, 300) : null;
}

/** The value after a label such as "Poste :" or "Lieu de travail -". */
function labelled(lines: string[], labels: RegExp): string | null {
  for (const line of lines) {
    const m = fold(line).match(
      new RegExp(`^\\W*(?:${labels.source})\\s*[:\\-–]\\s*(.+)$`),
    );
    if (m) {
      // Same text, original accents: cut at the same offset.
      const value = line.slice(line.length - m[1]!.length).trim();
      if (value) return value;
    }
  }
  return null;
}

const wordIn = (n: string, name: string) =>
  new RegExp(
    `(^|[^a-z0-9])${fold(name).replace(/-/g, "[- ]")}($|[^a-z0-9])`,
  ).test(n);

function cityIn(text: string): string | null {
  const n = fold(text);
  if (/\b(teletravail|full remote)\b/.test(n)) return "Télétravail";
  const commune = ABIDJAN_COMMUNES.find((c) => wordIn(n, c));
  if (commune) return `Abidjan · ${commune}`;
  return IVORIAN_CITIES.find((c) => wordIn(n, c)) ?? null;
}

function contractIn(text: string): (typeof CONTRACT_TYPES)[number] | null {
  const n = fold(text);
  if (/\bcdi\b/.test(n)) return "CDI";
  if (/\bcdd\b/.test(n)) return "CDD";
  if (/\balternance\b|\bapprentissage\b/.test(n)) return "Alternance";
  if (/\bstage\b|\bstagiaire/.test(n)) return "Stage";
  if (/\binterim\b/.test(n)) return "Intérim";
  if (/\bfreelance\b/.test(n)) return "Freelance";
  return null;
}

function titleIn(lines: string[]): string | null {
  const label = labelled(
    lines,
    /poste|intitule du poste|intitule|titre du poste|fonction|emploi/,
  );
  if (label) return cleanTitle(label);
  for (const line of lines.slice(0, 12)) {
    const m = line.match(
      /\b(?:recrute|recherche|recrutons|cherche)\s+(?:un|une|des|d['’]un|d['’]une|\d+)?\s*(.{3,80}?)(?:\s+(?:pour|à|a|au|en|dans|h\/f)\b|[.,;!(]|$)/i,
    );
    if (m) {
      const t = cleanTitle(m[1]);
      if (t && !/^(profil|candidat)/i.test(t)) return t;
    }
  }
  const first = lines.find((l) => l.length >= 3 && l.length <= 90);
  return first ? cleanTitle(first) : null;
}

function companyIn(lines: string[]): string | null {
  const label = labelled(
    lines,
    /entreprise|societe|structure|employeur|cabinet|organisation|recruteur|client/,
  );
  if (label) return label.slice(0, 200);
  for (const line of lines.slice(0, 8)) {
    const m = line.match(/^(.{2,60}?)\s+(?:recrute|recherche)\b/i);
    if (m && !/^(on|nous|urgent|avis|je|notre|une|un)\b/i.test(m[1]!.trim()))
      return m[1]!.trim().replace(/[\s:,-]+$/, "");
  }
  return null;
}

function salaryIn(lines: string[]): { min: number | null; max: number | null } {
  for (const line of lines) {
    const n = fold(line);
    if (!/salaire|remuneration|\bpaye\b|par mois|mensuel|net\b|brut\b/.test(n))
      continue;
    if (/frais|caution|versement|payer/.test(n)) continue;
    const s = parseSalaryFcfa(line);
    if (s.min || s.max) return s;
  }
  return { min: null, max: null };
}

function skillsIn(lines: string[], text: string): string[] {
  const listed =
    labelled(lines, /competences|competences requises|outils|logiciels/)
      ?.split(/[,;/•]|\bet\b/)
      .map((s) => s.trim().replace(/\.$/, ""))
      .filter((s) => s.length >= 2 && s.length <= 40) ?? [];
  const known = detectSkills(text);
  const all: string[] = [];
  for (const raw of [...listed, ...known]) {
    // The usual spelling when the skill is a known one ("permis B" → "Permis B").
    const s =
      known.find((k) => fold(k) === fold(raw)) ??
      raw.charAt(0).toUpperCase() + raw.slice(1);
    if (!all.some((a) => fold(a) === fold(s))) all.push(s);
  }
  return all.slice(0, 15);
}

export function extractByRules(input: {
  text: string;
  fields?: PageFields;
  sourceUrl?: string | null;
}): ExternalDraft {
  const text = cleanText(input.text, 12_000) ?? "";
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const f = input.fields ?? {};
  const title = (f.title && cleanTitle(f.title)) || titleIn(lines);
  const cityLabel = labelled(
    lines,
    /lieu de travail|lieu|localisation|ville|zone|affectation/,
  );
  const contractLabel = labelled(
    lines,
    /type de contrat|contrat|nature du contrat/,
  );
  const salaryField = f.salary ? parseSalaryFcfa(f.salary) : null;
  const salary =
    salaryField && (salaryField.min || salaryField.max)
      ? salaryField
      : salaryIn(lines);
  const deadlineField =
    f.deadline && /^\d{4}-\d{2}-\d{2}/.test(f.deadline)
      ? f.deadline.slice(0, 10)
      : null;
  return {
    title: title ?? "",
    company: f.company ?? companyIn(lines),
    city:
      (f.city && normalizeCity(f.city)) ||
      (cityLabel && normalizeCity(cityLabel)) ||
      cityIn(text),
    contractType:
      normalizeContract(f.contract ?? contractLabel ?? "") ?? contractIn(text),
    salaryMin: salary.min,
    salaryMax: salary.max,
    skills: skillsIn(lines, text),
    deadline: deadlineField ?? findDeadline(text),
    contact: findContact(text),
    description: text ? text.slice(0, 8_000) : null,
    sourceUrl: input.sourceUrl ?? null,
  };
}

export const ruleExtractor: OfferExtractor = {
  name: "rules",
  async extract(input) {
    return extractByRules(input);
  },
};

export function getOfferExtractor(): OfferExtractor {
  return ruleExtractor;
}
