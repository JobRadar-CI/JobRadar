import type { CvSection } from "./sections";
import { SECTION_IDS } from "./sections";
import type { CvStyle } from "./style";

/**
 * The 20 CV templates (MODULES_A_CONSTRUIRE §M3). One content, many layouts: a template
 * only decides how the same CvProfile is laid out. Rights (free / pass), order and
 * activation are read from the `cv_templates` table, never from here.
 */

export type Layout =
  | "classic"
  | "band"
  | "sidebar"
  | "margin"
  | "centered"
  | "timeline"
  | "minimal"
  | "dense"
  | "shapes";

export type Design = {
  /** Header look: bottom rule, coloured band, centred, plain, split (name | contact). */
  header: "rule" | "band" | "center" | "plain" | "split";
  /** Section titles: coloured caps, side bar, full rule, short underline, centred, small, pill. */
  titles: "color" | "bar" | "rule" | "underline" | "center" | "small" | "pill";
  /** Side column tone (sidebar layouts). */
  sidebar?: "accent" | "dark" | "tint";
  /** Decorative shapes (shapes layout). */
  shapes?: "circle" | "corner";
  /** Experiences laid out on a time line. */
  timeline?: boolean;
  /** Section order of the template (education first for a first job). */
  order?: readonly CvSection[];
};

export type TemplateDef = {
  slug: string;
  name: string;
  layout: Layout;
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
    layout: "classic",
    ats: "++",
    photo: false,
    hint: "Une colonne sobre et aérée : convient à tous les postes.",
    tags: ["sobre"],
    defaultStyle: { color: "#2563EB", font: "marque" },
    design: { header: "rule", titles: "color" },
  },
  {
    slug: "moderne",
    name: "Moderne",
    layout: "band",
    ats: "+",
    photo: false,
    hint: "Bandeau de couleur en tête, pour sortir du lot.",
    tags: [],
    defaultStyle: { color: "#081D35", font: "marque" },
    design: { header: "band", titles: "bar" },
  },
  {
    slug: "abidjan",
    name: "Abidjan",
    layout: "sidebar",
    ats: "+",
    photo: true,
    hint: "Colonne de couleur pour le contact et les compétences.",
    tags: [],
    defaultStyle: { color: "#0E6B5C", font: "geometrique" },
    design: { header: "plain", titles: "color", sidebar: "accent" },
  },
  {
    slug: "lagune",
    name: "Lagune",
    layout: "margin",
    ats: "++",
    photo: false,
    hint: "Titres dans la marge : lecture rapide, très lisible par les logiciels.",
    tags: ["sobre"],
    defaultStyle: { color: "#0E7490", font: "sobre" },
    design: { header: "rule", titles: "small" },
  },
  {
    slug: "plateau",
    name: "Plateau",
    layout: "centered",
    ats: "++",
    photo: false,
    hint: "Centré et élégant, pour les postes de bureau et de direction.",
    tags: ["sobre"],
    defaultStyle: { color: "#1E3A8A", font: "elegante" },
    design: { header: "center", titles: "center" },
  },
  {
    slug: "ebene",
    name: "Ébène",
    layout: "sidebar",
    ats: "+",
    photo: true,
    hint: "Colonne sombre et photo : un CV qui a du caractère.",
    tags: [],
    defaultStyle: { color: "#1F2937", font: "marque" },
    design: { header: "plain", titles: "rule", sidebar: "dark" },
  },
  {
    slug: "savane",
    name: "Savane",
    layout: "timeline",
    ats: "+",
    photo: false,
    hint: "Ton parcours sur une frise : idéal pour montrer ta progression.",
    tags: [],
    defaultStyle: { color: "#B45309", font: "geometrique" },
    design: { header: "rule", titles: "underline", timeline: true },
  },
  {
    slug: "atlantique",
    name: "Atlantique",
    layout: "band",
    ats: "+",
    photo: true,
    hint: "Bandeau bleu et photo, pour les métiers en contact client.",
    tags: [],
    defaultStyle: { color: "#1D4ED8", font: "sobre" },
    design: { header: "band", titles: "rule" },
  },
  {
    slug: "baobab",
    name: "Baobab",
    layout: "classic",
    ats: "++",
    photo: false,
    hint: "Classique et solide, titres soulignés.",
    tags: ["sobre"],
    defaultStyle: { color: "#3F6212", font: "robuste" },
    design: { header: "split", titles: "rule" },
  },
  {
    slug: "ivoire",
    name: "Ivoire",
    layout: "minimal",
    ats: "++",
    photo: false,
    hint: "Minimaliste et aéré : le contenu avant tout.",
    tags: ["sobre"],
    defaultStyle: { color: "#081D35", font: "sobre", spacing: "aere" },
    design: { header: "plain", titles: "small" },
  },
  {
    slug: "cacao",
    name: "Cacao",
    layout: "sidebar",
    ats: "+",
    photo: true,
    hint: "Colonne claire aux tons chauds, avec photo.",
    tags: [],
    defaultStyle: { color: "#7C2D12", font: "classique" },
    design: { header: "plain", titles: "color", sidebar: "tint" },
  },
  {
    slug: "horizon",
    name: "Horizon",
    layout: "margin",
    ats: "+",
    photo: false,
    hint: "Titres en marge avec une touche de couleur.",
    tags: [],
    defaultStyle: { color: "#6D28D9", font: "geometrique" },
    design: { header: "split", titles: "pill" },
  },
  {
    slug: "prestige",
    name: "Prestige",
    layout: "centered",
    ats: "++",
    photo: false,
    hint: "Typographie classique, pour la finance, le droit, la direction.",
    tags: ["sobre"],
    defaultStyle: { color: "#111827", font: "classique" },
    design: { header: "center", titles: "rule" },
  },
  {
    slug: "chronologie",
    name: "Chronologie",
    layout: "timeline",
    ats: "+",
    photo: false,
    hint: "Frise verte et titres marqués : un parcours facile à suivre.",
    tags: [],
    defaultStyle: { color: "#0B7F5D", font: "marque" },
    design: { header: "band", titles: "bar", timeline: true },
  },
  {
    slug: "compact",
    name: "Compact",
    layout: "dense",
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
    design: { header: "split", titles: "rule" },
  },
  {
    slug: "creatif",
    name: "Créatif",
    layout: "shapes",
    ats: "+",
    photo: true,
    hint: "Formes et couleurs, pour la communication et le design.",
    tags: ["creatif"],
    defaultStyle: { color: "#BE185D", font: "geometrique" },
    design: { header: "plain", titles: "pill", shapes: "circle" },
  },
  {
    slug: "manguier",
    name: "Manguier",
    layout: "shapes",
    ats: "+",
    photo: true,
    hint: "Couleurs chaudes et coin graphique, plein d’énergie.",
    tags: ["creatif"],
    defaultStyle: { color: "#C2410C", font: "marque" },
    design: { header: "plain", titles: "bar", shapes: "corner" },
  },
  {
    slug: "tech",
    name: "Tech",
    layout: "dense",
    ats: "++",
    photo: false,
    hint: "Compétences en tête, dense et net : métiers techniques et informatique.",
    tags: ["sobre"],
    defaultStyle: { color: "#2563EB", font: "robuste", size: "s" },
    design: {
      header: "rule",
      titles: "color",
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
    layout: "minimal",
    ats: "++",
    photo: false,
    hint: "Sobre et lisible, formation mise en avant : recherche, enseignement.",
    tags: ["sobre"],
    defaultStyle: { color: "#334155", font: "elegante" },
    design: { header: "center", titles: "small", order: FIRST_JOB },
  },
  {
    slug: "premier-emploi",
    name: "Premier emploi",
    layout: "band",
    ats: "++",
    photo: false,
    hint: "Formation en tête : idéal pour un premier emploi ou un stage.",
    tags: [],
    defaultStyle: { color: "#0B7F5D", font: "marque" },
    design: { header: "band", titles: "color", order: FIRST_JOB },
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
    test: (t: TemplateDef) =>
      t.layout === "shapes" || t.tags.includes("creatif"),
  },
} as const;
export type FilterId = keyof typeof FILTERS;
