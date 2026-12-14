import localFont from "next/font/local";
import type { FontFamily } from "@/lib/cv/templates/style";

/**
 * The CV fonts for the on-screen preview: the very files embedded in the PDF, so the
 * preview matches the download. Loaded only on the pages that show a CV (no preload).
 */
const inter = localFont({
  src: [
    {
      path: "../../../node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2",
      weight: "400",
    },
    {
      path: "../../../node_modules/@fontsource/inter/files/inter-latin-700-normal.woff2",
      weight: "700",
    },
  ],
  variable: "--cv-inter",
  preload: false,
  display: "swap",
});
const poppins = localFont({
  src: [
    {
      path: "../../../node_modules/@fontsource/poppins/files/poppins-latin-700-normal.woff2",
      weight: "700",
    },
  ],
  variable: "--cv-poppins",
  preload: false,
  display: "swap",
});
const montserrat = localFont({
  src: [
    {
      path: "../../../node_modules/@fontsource/montserrat/files/montserrat-latin-700-normal.woff2",
      weight: "700",
    },
  ],
  variable: "--cv-montserrat",
  preload: false,
  display: "swap",
});
const dmSans = localFont({
  src: [
    {
      path: "../../../node_modules/@fontsource/dm-sans/files/dm-sans-latin-400-normal.woff2",
      weight: "400",
    },
    {
      path: "../../../node_modules/@fontsource/dm-sans/files/dm-sans-latin-700-normal.woff2",
      weight: "700",
    },
  ],
  variable: "--cv-dmsans",
  preload: false,
  display: "swap",
});
const playfair = localFont({
  src: [
    {
      path: "../../../node_modules/@fontsource/playfair-display/files/playfair-display-latin-700-normal.woff2",
      weight: "700",
    },
  ],
  variable: "--cv-playfair",
  preload: false,
  display: "swap",
});
const lora = localFont({
  src: [
    {
      path: "../../../node_modules/@fontsource/lora/files/lora-latin-400-normal.woff2",
      weight: "400",
    },
    {
      path: "../../../node_modules/@fontsource/lora/files/lora-latin-700-normal.woff2",
      weight: "700",
    },
  ],
  variable: "--cv-lora",
  preload: false,
  display: "swap",
});
const merriweather = localFont({
  src: [
    {
      path: "../../../node_modules/@fontsource/merriweather/files/merriweather-latin-700-normal.woff2",
      weight: "700",
    },
  ],
  variable: "--cv-merriweather",
  preload: false,
  display: "swap",
});
const robotoSlab = localFont({
  src: [
    {
      path: "../../../node_modules/@fontsource/roboto-slab/files/roboto-slab-latin-700-normal.woff2",
      weight: "700",
    },
  ],
  variable: "--cv-robotoslab",
  preload: false,
  display: "swap",
});

export const CV_FONT_CLASSES = [
  inter,
  poppins,
  montserrat,
  dmSans,
  playfair,
  lora,
  merriweather,
  robotoSlab,
]
  .map((f) => f.variable)
  .join(" ");

export const CV_FONT_CSS: Record<FontFamily, string> = {
  Inter: "var(--cv-inter), sans-serif",
  Poppins: "var(--cv-poppins), sans-serif",
  Montserrat: "var(--cv-montserrat), sans-serif",
  "DM Sans": "var(--cv-dmsans), sans-serif",
  "Playfair Display": "var(--cv-playfair), serif",
  Lora: "var(--cv-lora), serif",
  Merriweather: "var(--cv-merriweather), serif",
  "Roboto Slab": "var(--cv-robotoslab), serif",
};
