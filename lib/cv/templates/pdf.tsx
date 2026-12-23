import path from "node:path";
import {
  Document,
  Font,
  Image,
  Link,
  Page,
  Path,
  renderToBuffer,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import type { CvProfile } from "../schema";
import { CvLayout, type LayoutInput, type Prims, type Style } from "./layout";
import type { FontFamily, ResolvedStyle } from "./style";

type PdfStyle = Parameters<typeof StyleSheet.create>[0][string];
const ps = (s?: Style) => (s ?? {}) as PdfStyle;

/** Font files embedded in the PDF (free OFL fonts, see next.config tracing). */
export const PDF_FONT_FILES: Record<
  FontFamily,
  { pkg: string; weights: number[] }
> = {
  Inter: { pkg: "inter", weights: [400, 700] },
  Poppins: { pkg: "poppins", weights: [700] },
  Montserrat: { pkg: "montserrat", weights: [700] },
  "DM Sans": { pkg: "dm-sans", weights: [400, 700] },
  "Playfair Display": { pkg: "playfair-display", weights: [700] },
  Lora: { pkg: "lora", weights: [400, 700] },
  Merriweather: { pkg: "merriweather", weights: [700] },
  "Roboto Slab": { pkg: "roboto-slab", weights: [700] },
};

export const fontFile = (pkg: string, weight: number) =>
  `./node_modules/@fontsource/${pkg}/files/${pkg}-latin-${weight}-normal.woff`;

let fontsReady = false;

export function registerCvFonts() {
  if (fontsReady) return;
  for (const [family, { pkg, weights }] of Object.entries(PDF_FONT_FILES))
    Font.register({
      family,
      fonts: weights.map((w) => ({
        src: path.join(process.cwd(), fontFile(pkg, w)),
        fontWeight: w,
      })),
    });
  // Keep words whole: French hyphenation by syllable is not supported.
  Font.registerHyphenationCallback((word) => [word]);
  fontsReady = true;
}

const PDF: Prims = {
  Page: ({ size, style, children }) => (
    <Page size={size} style={ps(style)} wrap>
      {children}
    </Page>
  ),
  View: ({ style, children, wrap, fixed }) => (
    <View style={ps(style)} wrap={wrap} fixed={fixed}>
      {children}
    </View>
  ),
  Text: ({ style, children, minPresenceAhead, fixed, render }) => (
    <Text
      style={ps(style)}
      minPresenceAhead={minPresenceAhead}
      fixed={fixed}
      render={render}
    >
      {children}
    </Text>
  ),
  Link: ({ href, style, children }) => (
    <Link src={href} style={ps(style)}>
      {children}
    </Link>
  ),
  // eslint-disable-next-line jsx-a11y/alt-text -- PDF images take no alt text
  Image: ({ src, style }) => <Image src={src} style={ps(style)} />,
  Icon: ({ d, size, color }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={d}
        stroke={color}
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
      />
    </Svg>
  ),
};

export function CvPdfDocument({ input }: { input: LayoutInput }) {
  const name = input.profile.identity.fullName ?? "";
  return (
    <Document
      title={`CV ${name}`.trim()}
      author={name || undefined}
      creator="JobRadar"
      producer="JobRadar"
      language="fr"
    >
      <CvLayout P={PDF} input={input} />
    </Document>
  );
}

export async function renderLayoutPdf(input: LayoutInput): Promise<Buffer> {
  registerCvFonts();
  return renderToBuffer(<CvPdfDocument input={input} />);
}

/** Number of pages of a rendered PDF (page objects, not the page tree). */
export function countPages(pdf: Buffer): number {
  return pdf.toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g)?.length ?? 0;
}

/**
 * « Tenir sur une page » (M3): tightens the spacing, then the text size, and keeps the
 * first version that fits. If nothing fits, the tightest one is returned with `pages` > 1
 * so the editor can say what to shorten.
 */
export async function renderFitted(
  input: LayoutInput,
): Promise<{ pdf: Buffer; style: ResolvedStyle; pages: number }> {
  const steps: ResolvedStyle[] = [input.style];
  if (input.style.onePage) {
    const s = input.style;
    if (s.spacing !== "serre") steps.push({ ...s, spacing: "serre" });
    if (s.size !== "s") steps.push({ ...s, spacing: "serre", size: "s" });
  }
  let last: { pdf: Buffer; style: ResolvedStyle; pages: number } | null = null;
  for (const style of steps) {
    const pdf = await renderLayoutPdf({ ...input, style });
    last = { pdf, style, pages: countPages(pdf) };
    if (last.pages <= 1 || !input.style.onePage) return last;
  }
  return last!;
}

export type { CvProfile };
