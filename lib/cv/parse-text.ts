import { parseDateRange } from "./dates";
import { emptyCvProfile, type CvExperience, type CvProfile } from "./schema";

/**
 * Rule-based reader for the text of a French CV. It only copies what is written in the
 * document (CLAUDE.md §9: never invent). Used by the rules extractor and as a fallback.
 */

type Section =
  | "header"
  | "summary"
  | "experience"
  | "education"
  | "skills"
  | "languages"
  | "certifications"
  | "other";

const HEADINGS: Array<[Section, RegExp]> = [
  [
    "summary",
    /^(profil( professionnel)?|resume|a propos( de moi)?|objectif( professionnel)?|presentation)$/,
  ],
  [
    "experience",
    /^(experiences?( professionnelles?)?|parcours( professionnel)?|emplois?|historique professionnel|stages? et experiences?)$/,
  ],
  [
    "education",
    /^(formations?( academiques?)?|education|etudes|diplomes?( et formations?)?|cursus( scolaire| academique)?)$/,
  ],
  [
    "skills",
    /^(competences?( cles| techniques| professionnelles)?|savoir[- ]faire|outils( maitrises)?|informatique|aptitudes)$/,
  ],
  ["languages", /^langues?( parlees)?$/],
  ["certifications", /^(certifications?|certificats?)$/],
  [
    "other",
    /^(centres? d['’ ]interets?|loisirs|hobbies|references?|activites extra[- ]professionnelles|informations? complementaires?)$/,
  ],
];

export const IVORIAN_CITIES = [
  "Abidjan",
  "Bouaké",
  "Yamoussoukro",
  "San-Pédro",
  "Daloa",
  "Korhogo",
  "Man",
  "Gagnoa",
  "Abengourou",
  "Divo",
  "Grand-Bassam",
  "Bingerville",
  "Anyama",
  "Soubré",
  "Odienné",
  "Séguéla",
  "Bondoukou",
  "Agboville",
  "Dabou",
  "Ferkessédougou",
];

const BULLET = /^[•\-–—*▪●◦·>»✓✔]\s*/;
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/;
const PHONE = /(\+?\d[\d\s().-]{7,}\d)/;
const DEGREE =
  /\b(licence|master|mast[eè]re|bts|dut|bac(calaur[eé]at)?|doctorat|dipl[oô]me|ing[eé]nieur|cap|bepc|bep|deug|mba|certificat|brevet|maitrise|ma[iî]trise)\b/i;

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[:•\-–—]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();

function headingOf(line: string): Section | null {
  if (line.length > 48) return null;
  const n = normalize(line);
  return HEADINGS.find(([, re]) => re.test(n))?.[0] ?? null;
}

const clean = (s: string) =>
  s
    .replace(/^[\s,;|:–—-]+|[\s,;|:–—-]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();

function findCity(text: string): string | null {
  for (const city of IVORIAN_CITIES) {
    const re = new RegExp(`\\b${normalize(city).replace(/-/g, "[- ]")}\\b`);
    if (re.test(normalize(text))) return city;
  }
  return null;
}

/** "Responsable entrepôt — Lagune Logistique, Abidjan" → title, company, city. */
export function splitRole(
  text: string,
): Pick<CvExperience, "title" | "company" | "city"> {
  const parts = text
    .split(/\s+[|@–—-]\s+|\s+chez\s+|,\s*/i)
    .map(clean)
    .filter(Boolean);
  const city = parts.length > 1 ? findCity(parts[parts.length - 1]!) : null;
  const named = city ? parts.slice(0, -1) : parts;
  return {
    title: named[0] ?? "",
    company: named[1] ?? null,
    city,
  };
}

/**
 * Splits list sections. With `stripLabels`, "Logiciels : SAP, Excel" gives SAP and Excel;
 * languages keep "Français : courant" whole.
 */
function splitList(lines: string[], stripLabels: boolean): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const rawLine of lines) {
    let line = rawLine.replace(BULLET, "");
    if (stripLabels) line = line.replace(/^[^:,;]{1,30}:\s*(?=\S)/, "");
    const separators = stripLabels
      ? /\s*[,;•|·]\s*|\s+[-–]\s+/
      : /\s*[,;•|·]\s*/;
    for (const raw of line.split(separators)) {
      const item = clean(raw);
      const key = normalize(item);
      if (item.length >= 2 && item.length <= 60 && !seen.has(key)) {
        seen.add(key);
        out.push(item);
      }
    }
  }
  return out;
}

function parseExperiences(lines: string[]): CvExperience[] {
  const entries: CvExperience[] = [];
  let pending: string[] = [];
  let current: CvExperience | null = null;

  for (const line of lines) {
    if (BULLET.test(line)) {
      const text = clean(line.replace(BULLET, ""));
      if (current && text) current.bullets.push(text);
      continue;
    }
    const range = parseDateRange(line);
    if (range) {
      const rest = clean(line.replace(range.match, "").replace(/\(\s*\)/g, ""));
      const header = rest || pending.join(" — ");
      const role = splitRole(header);
      current = {
        ...role,
        title: role.title || "Poste non précisé",
        start: range.start,
        end: range.end,
        current: range.current,
        bullets: [],
      };
      // A header line kept from before the dates and a role on the date line: header = company.
      if (rest && pending.length && !current.company)
        current.company = clean(pending.join(" "));
      entries.push(current);
      pending = [];
      continue;
    }
    if (
      current &&
      !current.company &&
      current.bullets.length === 0 &&
      line.length <= 80
    ) {
      const role = splitRole(line);
      current.company = role.title || null;
      current.city ??= role.city;
      continue;
    }
    if (current && line.length > 60) {
      current.bullets.push(clean(line));
      continue;
    }
    pending.push(line);
    if (pending.length > 2) pending.shift();
  }
  return entries.slice(0, 30);
}

function parseEducation(lines: string[]) {
  const items: CvProfile["education"] = [];
  for (const line of lines) {
    const text = clean(line.replace(BULLET, ""));
    const year = text.match(/\b(19[6-9]\d|20\d{2})\b/g)?.pop() ?? null;
    const withoutYears = clean(
      text.replace(/\b(19[6-9]\d|20\d{2})\b/g, "").replace(/[()]/g, ""),
    );
    if (DEGREE.test(text)) {
      const parts = withoutYears
        .split(/\s+[|–—-]\s+|,\s*/)
        .map(clean)
        .filter(Boolean);
      items.push({
        degree: parts[0] ?? withoutYears,
        school: parts[1] ?? null,
        year,
      });
    } else if (
      items.length &&
      !items[items.length - 1]!.school &&
      withoutYears
    ) {
      items[items.length - 1]!.school = withoutYears;
      items[items.length - 1]!.year ??= year;
    }
  }
  return items.slice(0, 15);
}

const PAGE_NUMBER = /^(page )?\d{1,2} ?(of|sur|de|\/) ?\d{1,2}$/i;

/** Reads the raw text of a CV into a structured profile. */
export function parseCvText(raw: string): CvProfile {
  const profile = emptyCvProfile();
  const lines = raw
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    // Page numbers printed by PDF tools ("1 of 1", "Page 2 sur 3", "1/2") are not content.
    .filter((l) => l && !PAGE_NUMBER.test(l));
  if (!lines.length) return profile;

  const sections: Record<Section, string[]> = {
    header: [],
    summary: [],
    experience: [],
    education: [],
    skills: [],
    languages: [],
    certifications: [],
    other: [],
  };
  let section: Section = "header";
  for (const line of lines) {
    const heading = headingOf(line);
    if (heading) {
      section = heading;
      continue;
    }
    sections[section].push(line);
  }

  const fullText = lines.join("\n");
  profile.identity.email = fullText.match(EMAIL)?.[0] ?? null;
  const phone =
    sections.header.join(" ").match(PHONE)?.[0] ?? fullText.match(PHONE)?.[0];
  profile.identity.phone = phone ? phone.replace(/[^\d+]/g, "") : null;
  profile.identity.city = findCity(sections.header.join(" ")) ?? null;

  const nameLine = sections.header
    .slice(0, 5)
    .find(
      (l) =>
        /^[\p{Lu}][\p{L}'’.-]+(\s+[\p{L}'’.-]+){1,3}$/u.test(l) &&
        !EMAIL.test(l) &&
        !/\d/.test(l),
    );
  profile.identity.fullName = nameLine ?? null;
  if (nameLine) {
    const after = sections.header[sections.header.indexOf(nameLine) + 1];
    if (
      after &&
      after.length <= 80 &&
      !EMAIL.test(after) &&
      !PHONE.test(after) &&
      !findCity(after)
    ) {
      profile.headline = after;
    }
  }

  const summary = sections.summary
    .map((l) => l.replace(BULLET, ""))
    .join(" ")
    .trim();
  profile.summary = summary ? summary.slice(0, 1500) : null;
  profile.experiences = parseExperiences(sections.experience);
  profile.education = parseEducation(sections.education);
  profile.skills = splitList(sections.skills, true).slice(0, 60);
  profile.languages = splitList(sections.languages, false).slice(0, 15);
  profile.certifications = sections.certifications
    .map((l) => clean(l.replace(BULLET, "")))
    .filter(Boolean)
    .slice(0, 20);
  return profile;
}
