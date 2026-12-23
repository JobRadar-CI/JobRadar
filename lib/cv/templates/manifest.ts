import type { CvSection } from "./sections";
import { SECTION_IDS } from "./sections";
import type { CvStyle } from "./style";

/**
 * The 20 CV templates (MODULES_A_CONSTRUIRE §M3). One content, many layouts: a template
 * only decides how the same CvProfile is laid out. Rights (free / pass), order and
 * activation are read from the `cv_templates` table, never from here.
 */

export type Design = {
  /** single column, coloured side column, two columns under the header, titles in the margin. */
  structure: "single" | "sidebar" | "columns" | "label";
  /** Side of the side column (sidebar and columns). */
  side?: "left" | "right";
  sideTone?: "dark" | "accent" | "tint";
  header:
    | "left"
    | "split"
    | "center"
    | "band"
    | "tintband"
    | "giant"
    | "boxed"
    | "bar";
  /** Section titles. */
  titles:
    | "rule"
    | "bar"
    | "underline"
    | "center"
    | "pill"
    | "icon"
    | "serif"
    | "block"
    | "dot"
    | "heavy";
  jobs: "plain" | "timeline" | "border" | "card" | "dates";
  skills: "list" | "inline" | "chips" | "outline" | "filled" | "grid";
  /** Language gauge, drawn only for the levels written in the CV. */
  gauge?: "dots" | "bar";
  /** Pictograms before the contact details. */
  icons?: boolean;
  decor?: readonly (
    "topstripe" | "leftbar" | "frame" | "blob" | "corner" | "rings"
  )[];
  /** Paper colour. */
  paper?: string;
  /** Second colour on dark backgrounds; by default a light tint of the chosen colour. */
  highlight?: string;
  /** Darkens the chosen colour in a coloured header. */
  shade?: number;
  nameScale?: number;
  /** A strip of figures taken from the CV under the header. */
  facts?: boolean;
  /** Profile and skills gathered in a tinted box. */
  summaryBox?: boolean;
  /** Section order of the template (education first for a first job). */
  order?: readonly CvSection[];
};

export type TemplateDef = {
  slug: string;
  name: string;
  ats: "++" | "+";
  photo: boolean;
  hint: string;
  tags: readonly ("sobre" | "creatif")[];
  defaultStyle: CvStyle;
  design: Design;
};

const FIRST_JOB: readonly CvSection[] = [
  "profil",
  "formation",
  "competences",
  "experience",
  "projets",
  "benevolat",
  "langues",
  "certifications",
  "permis",
  "interets",
  "references",
  "libre",
];

export const TEMPLATES = [
  {
    slug: "clair",
    name: "Clair",
    ats: "++",
    photo: true,
    hint: "Une colonne aérée, titres filetés : convient à tous les postes.",
    tags: ["sobre"],
    defaultStyle: { color: "#2563EB", font: "marque" },
    design: {
      structure: "single",
      header: "left",
      titles: "rule",
      jobs: "plain",
      skills: "chips",
      icons: true,
    },
  },
  {
    slug: "moderne",
    name: "Moderne",
    ats: "+",
    photo: true,
    hint: "Grand bandeau de couleur et postes soulignés d’un trait.",
    tags: [],
    defaultStyle: { color: "#1E2A5A", font: "marque" },
    design: {
      structure: "single",
      header: "band",
      titles: "bar",
      jobs: "border",
      skills: "filled",
      gauge: "bar",
      icons: true,
    },
  },
  {
    slug: "abidjan",
    name: "Abidjan",
    ats: "+",
    photo: true,
    hint: "Colonne de couleur à gauche, frise des postes.",
    tags: [],
    defaultStyle: { color: "#0E6B5C", font: "geometrique" },
    design: {
      structure: "sidebar",
      side: "left",
      sideTone: "accent",
      header: "left",
      titles: "underline",
      jobs: "timeline",
      skills: "list",
      gauge: "dots",
      icons: true,
      nameScale: 1.1,
    },
  },
  {
    slug: "lagune",
    name: "Lagune",
    ats: "++",
    photo: true,
    hint: "Titres dans la marge : lecture rapide, très lisible par les logiciels.",
    tags: ["sobre"],
    defaultStyle: { color: "#0E7490", font: "sobre", spacing: "serre" },
    design: {
      structure: "label",
      header: "split",
      titles: "serif",
      jobs: "plain",
      skills: "inline",
    },
  },
  {
    slug: "plateau",
    name: "Plateau",
    ats: "++",
    photo: true,
    hint: "Centré et élégant, pour les postes de bureau et de direction.",
    tags: ["sobre"],
    defaultStyle: { color: "#1E3A8A", font: "elegante" },
    design: {
      structure: "single",
      header: "center",
      titles: "center",
      jobs: "plain",
      skills: "inline",
      nameScale: 1.2,
    },
  },
  {
    slug: "ebene",
    name: "Ébène",
    ats: "+",
    photo: true,
    hint: "Colonne nuit et or, frise : un CV de prestige.",
    tags: [],
    defaultStyle: { color: "#24344F", font: "geometrique" },
    design: {
      structure: "sidebar",
      side: "left",
      sideTone: "dark",
      header: "left",
      titles: "rule",
      jobs: "timeline",
      skills: "list",
      gauge: "dots",
      icons: true,
      highlight: "#D4AF5A",
      nameScale: 1.25,
    },
  },
  {
    slug: "savane",
    name: "Savane",
    ats: "+",
    photo: true,
    hint: "En-tête doux et frise chronologique, tons chauds.",
    tags: [],
    defaultStyle: { color: "#9A4A0B", font: "geometrique", spacing: "serre" },
    design: {
      structure: "single",
      header: "tintband",
      titles: "icon",
      jobs: "timeline",
      skills: "outline",
      gauge: "dots",
      icons: true,
    },
  },
  {
    slug: "atlantique",
    name: "Atlantique",
    ats: "+",
    photo: true,
    hint: "Colonne nuit à droite et postes en cartes.",
    tags: [],
    defaultStyle: { color: "#1D4ED8", font: "sobre" },
    design: {
      structure: "sidebar",
      side: "right",
      sideTone: "dark",
      header: "left",
      titles: "dot",
      jobs: "card",
      skills: "chips",
      gauge: "bar",
      icons: true,
      nameScale: 1.15,
    },
  },
  {
    slug: "baobab",
    name: "Baobab",
    ats: "+",
    photo: true,
    hint: "Colonne claire à droite, solide et classique.",
    tags: ["sobre"],
    defaultStyle: { color: "#3F6212", font: "robuste" },
    design: {
      structure: "sidebar",
      side: "right",
      sideTone: "tint",
      header: "bar",
      titles: "underline",
      jobs: "plain",
      skills: "list",
      gauge: "bar",
      icons: true,
    },
  },
  {
    slug: "ivoire",
    name: "Ivoire",
    ats: "++",
    photo: true,
    hint: "Style magazine : grand nom, papier ivoire, titres en marge.",
    tags: ["sobre"],
    defaultStyle: { color: "#A4492A", font: "elegante", spacing: "serre" },
    design: {
      structure: "label",
      header: "left",
      titles: "serif",
      jobs: "plain",
      skills: "outline",
      gauge: "dots",
      icons: true,
      decor: ["topstripe"],
      paper: "#FCFAF6",
      nameScale: 1.65,
    },
  },
  {
    slug: "cacao",
    name: "Cacao",
    ats: "+",
    photo: true,
    hint: "Colonne crème à gauche, avec photo, tons cacao.",
    tags: [],
    defaultStyle: { color: "#7C2D12", font: "classique" },
    design: {
      structure: "sidebar",
      side: "left",
      sideTone: "tint",
      header: "left",
      titles: "block",
      jobs: "plain",
      skills: "list",
      gauge: "dots",
      icons: true,
    },
  },
  {
    slug: "horizon",
    name: "Horizon",
    ats: "+",
    photo: true,
    hint: "Bandeau profond, chiffres clés et deux colonnes.",
    tags: [],
    defaultStyle: { color: "#0E5A50", font: "marque" },
    design: {
      structure: "columns",
      side: "right",
      header: "band",
      titles: "icon",
      jobs: "border",
      skills: "chips",
      gauge: "bar",
      icons: true,
      decor: ["rings"],
      shade: 0.25,
      highlight: "#4BE3B5",
      facts: true,
    },
  },
  {
    slug: "prestige",
    name: "Prestige",
    ats: "++",
    photo: true,
    hint: "Cadre fin et typographie classique : finance, droit, direction.",
    tags: ["sobre"],
    defaultStyle: { color: "#5C4A1E", font: "classique" },
    design: {
      structure: "single",
      header: "center",
      titles: "center",
      jobs: "plain",
      skills: "inline",
      decor: ["frame"],
      paper: "#FFFEFA",
    },
  },
  {
    slug: "chronologie",
    name: "Chronologie",
    ats: "+",
    photo: true,
    hint: "Les périodes en grands repères : un parcours qui saute aux yeux.",
    tags: [],
    defaultStyle: { color: "#0B7F5D", font: "marque", spacing: "serre" },
    design: {
      structure: "single",
      header: "boxed",
      titles: "heavy",
      jobs: "dates",
      skills: "chips",
      icons: true,
    },
  },
  {
    slug: "compact",
    name: "Compact",
    ats: "++",
    photo: false,
    hint: "Tout tient sur une page dense : pour les parcours riches.",
    tags: ["sobre"],
    defaultStyle: {
      color: "#081D35",
      font: "sobre",
      size: "s",
      spacing: "serre",
    },
    design: {
      structure: "single",
      header: "split",
      titles: "block",
      jobs: "plain",
      skills: "grid",
      summaryBox: true,
    },
  },
  {
    slug: "creatif",
    name: "Créatif",
    ats: "+",
    photo: true,
    hint: "Grandes formes rondes et étiquettes : communication, design.",
    tags: ["creatif"],
    defaultStyle: { color: "#BE185D", font: "geometrique" },
    design: {
      structure: "columns",
      side: "left",
      header: "left",
      titles: "pill",
      jobs: "card",
      skills: "filled",
      gauge: "dots",
      icons: true,
      decor: ["blob"],
      nameScale: 1.45,
    },
  },
  {
    slug: "manguier",
    name: "Manguier",
    ats: "+",
    photo: true,
    hint: "Formes rondes aux couleurs chaudes, pleines d’énergie.",
    tags: ["creatif"],
    defaultStyle: { color: "#C2410C", font: "marque" },
    design: {
      structure: "columns",
      side: "right",
      header: "giant",
      titles: "bar",
      jobs: "timeline",
      skills: "outline",
      gauge: "bar",
      icons: true,
      decor: ["corner"],
      nameScale: 1.3,
    },
  },
  {
    slug: "tech",
    name: "Tech",
    ats: "++",
    photo: false,
    hint: "Compétences en tête, barre latérale : informatique et technique.",
    tags: ["sobre"],
    defaultStyle: { color: "#1D4ED8", font: "robuste", size: "s" },
    design: {
      structure: "single",
      header: "left",
      titles: "block",
      jobs: "border",
      skills: "filled",
      decor: ["leftbar"],
      order: [
        "profil",
        "competences",
        "experience",
        "projets",
        "formation",
        "certifications",
        "langues",
        "benevolat",
        "permis",
        "interets",
        "references",
        "libre",
      ],
    },
  },
  {
    slug: "academique",
    name: "Académique",
    ats: "++",
    photo: false,
    hint: "Sobre et lisible, formation mise en avant : recherche, enseignement.",
    tags: ["sobre"],
    defaultStyle: { color: "#334155", font: "elegante" },
    design: {
      structure: "label",
      header: "center",
      titles: "serif",
      jobs: "plain",
      skills: "grid",
      order: FIRST_JOB,
    },
  },
  {
    slug: "premier-emploi",
    name: "Premier emploi",
    ats: "++",
    photo: true,
    hint: "Formation en tête : idéal pour un premier emploi ou un stage.",
    tags: [],
    defaultStyle: { color: "#0B7F5D", font: "marque" },
    design: {
      structure: "single",
      header: "bar",
      titles: "dot",
      jobs: "plain",
      skills: "chips",
      gauge: "dots",
      icons: true,
      nameScale: 1.2,
      order: FIRST_JOB,
    },
  },
] as const satisfies readonly TemplateDef[];

export type CvTemplate = (typeof TEMPLATES)[number]["slug"];
export const CV_TEMPLATES = TEMPLATES.map((t) => t.slug) as CvTemplate[];
export const DEFAULT_TEMPLATE: CvTemplate = "clair";

const BY_SLUG = new Map<string, TemplateDef>(TEMPLATES.map((t) => [t.slug, t]));

export const isCvTemplate = (v: unknown): v is CvTemplate =>
  typeof v === "string" && BY_SLUG.has(v);

export function getTemplate(slug: string | null | undefined): TemplateDef {
  return BY_SLUG.get(slug ?? "") ?? BY_SLUG.get(DEFAULT_TEMPLATE)!;
}

/** Section order of a template (education first for "Premier emploi", skills for "Tech"). */
export const templateOrder = (t: TemplateDef): readonly CvSection[] =>
  t.design.order ?? SECTION_IDS;

/** Gallery filters (M3): ATS ++, with photo, sober, creative. */
export const FILTERS = {
  ats: { label: "ATS ++", test: (t: TemplateDef) => t.ats === "++" },
  photo: { label: "Avec photo", test: (t: TemplateDef) => t.photo },
  sobre: {
    label: "Sobres",
    test: (t: TemplateDef) => t.tags.includes("sobre"),
  },
  creatif: {
    label: "Créatifs",
    test: (t: TemplateDef) => t.tags.includes("creatif"),
  },
} as const;
export type FilterId = keyof typeof FILTERS;
