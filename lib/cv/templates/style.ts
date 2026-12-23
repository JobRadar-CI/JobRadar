import { z } from "zod";

/**
 * Look of a CV (M3 "Style" tab): colour, fonts, text size, spacing, photo, paper format.
 * Changing any of it never changes the content.
 */

export const FONT_PAIRS = {
  marque: { label: "Poppins + Inter", heading: "Poppins", body: "Inter" },
  sobre: { label: "Inter", heading: "Inter", body: "Inter" },
  geometrique: {
    label: "Montserrat + DM Sans",
    heading: "Montserrat",
    body: "DM Sans",
  },
  elegante: {
    label: "Playfair Display + Lora",
    heading: "Playfair Display",
    body: "Lora",
  },
  classique: {
    label: "Merriweather + Inter",
    heading: "Merriweather",
    body: "Inter",
  },
  robuste: {
    label: "Roboto Slab + Inter",
    heading: "Roboto Slab",
    body: "Inter",
  },
} as const;
export type FontPairId = keyof typeof FONT_PAIRS;
export const FONT_PAIR_IDS = Object.keys(FONT_PAIRS) as FontPairId[];
export type FontFamily =
  | "Poppins"
  | "Inter"
  | "Montserrat"
  | "DM Sans"
  | "Playfair Display"
  | "Lora"
  | "Merriweather"
  | "Roboto Slab";

/** 8 colours that all read well on white (WCAG AA, checked by test). */
export const PALETTE = [
  { hex: "#081D35", label: "Bleu nuit" },
  { hex: "#2563EB", label: "Bleu" },
  { hex: "#0B7F5D", label: "Vert" },
  { hex: "#0E7490", label: "Sarcelle" },
  { hex: "#6D28D9", label: "Violet" },
  { hex: "#9F1239", label: "Bordeaux" },
  { hex: "#B45309", label: "Terre" },
  { hex: "#334155", label: "Ardoise" },
] as const;

export const SIZES = { s: "Petit", m: "Normal", l: "Grand" } as const;
export const SPACINGS = {
  serre: "Serré",
  normal: "Normal",
  aere: "Aéré",
} as const;
export const FORMATS = { A4: "A4", LETTER: "Lettre US" } as const;

const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

/** Stored in cv_documents.style; every field optional (the template gives the default). */
export const cvStyleSchema = z.object({
  color: hex.optional(),
  font: z.enum(FONT_PAIR_IDS as [FontPairId, ...FontPairId[]]).optional(),
  size: z.enum(["s", "m", "l"]).optional(),
  spacing: z.enum(["serre", "normal", "aere"]).optional(),
  photo: z.boolean().optional(),
  photoShape: z.enum(["rond", "carre"]).optional(),
  format: z.enum(["A4", "LETTER"]).optional(),
  onePage: z.boolean().optional(),
});
export type CvStyle = z.infer<typeof cvStyleSchema>;
export type ResolvedStyle = Required<CvStyle>;

export const DEFAULT_STYLE: ResolvedStyle = {
  color: "#2563EB",
  font: "marque",
  size: "m",
  spacing: "normal",
  photo: false,
  photoShape: "rond",
  format: "A4",
  onePage: false,
};

/** Reads a stored style; anything invalid falls back to the template default. */
export function parseStyle(raw: unknown): CvStyle {
  const parsed = cvStyleSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : {};
}

export function resolveStyle(
  templateDefault: CvStyle,
  style: CvStyle,
  allowPhoto: boolean,
): ResolvedStyle {
  const merged = { ...DEFAULT_STYLE, ...templateDefault, ...style };
  return {
    ...merged,
    color: readableColor(merged.color),
    photo: allowPhoto && merged.photo,
  };
}

// --- Contrast (WCAG 2.1) -------------------------------------------------------------

function channel(c: number) {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance(color: string): number {
  const n = parseInt(color.slice(1), 16);
  return (
    0.2126 * channel((n >> 16) & 255) +
    0.7152 * channel((n >> 8) & 255) +
    0.0722 * channel(n & 255)
  );
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

/** AA for normal text against white. */
export const isReadable = (color: string) => contrast(color, "#FFFFFF") >= 4.5;

/** A free colour too light for text on white is darkened until it passes AA. */
export function readableColor(color: string): string {
  let n = parseInt(color.slice(1), 16);
  let current = color.toUpperCase();
  for (let i = 0; i < 40 && !isReadable(current); i++) {
    const r = Math.floor(((n >> 16) & 255) * 0.92);
    const g = Math.floor(((n >> 8) & 255) * 0.92);
    const b = Math.floor((n & 255) * 0.92);
    n = (r << 16) | (g << 8) | b;
    current = `#${n.toString(16).padStart(6, "0").toUpperCase()}`;
  }
  return current;
}

/** Same hue, darker: coloured headers and side columns. */
export function shade(color: string, amount: number): string {
  const n = parseInt(color.slice(1), 16);
  const mix = (c: number) => Math.round(c * (1 - amount));
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0").toUpperCase()}`;
}

/** Same hue, very light: backgrounds of tags and side panels. */
export function tint(color: string, amount = 0.9): string {
  const n = parseInt(color.slice(1), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0").toUpperCase()}`;
}

/** Point sizes and gaps derived from the style (shared by the PDF and the preview). */
export function metrics(style: ResolvedStyle) {
  const body = { s: 9, m: 10, l: 11 }[style.size];
  const gap = { serre: 0.7, normal: 1, aere: 1.3 }[style.spacing];
  return {
    body,
    small: body - 1,
    name: body * 2.3,
    headline: body + 1.5,
    title: body + 0.5,
    gap,
    section: Math.round(14 * gap),
    entry: Math.round(8 * gap),
    pad: Math.round(40 * (style.spacing === "serre" ? 0.75 : 1)),
    lineHeight: style.spacing === "serre" ? 1.3 : 1.4,
  };
}
export type Metrics = ReturnType<typeof metrics>;

export const PAGE_SIZE = {
  A4: { width: 595.28, height: 841.89 },
  LETTER: { width: 612, height: 792 },
} as const;

/** Page width in CSS pixels (1pt = 4/3 px), for the on-screen sheet. */
export const sheetWidthPx = (input: { style: { format: "A4" | "LETTER" } }) =>
  (PAGE_SIZE[input.style.format].width * 4) / 3;
