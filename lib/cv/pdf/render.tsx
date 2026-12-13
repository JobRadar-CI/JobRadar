import path from "node:path";
import { Font, renderToBuffer } from "@react-pdf/renderer";
import type { CvProfile } from "../schema";
import { CvDocument } from "./CvDocument";
import type { CvTemplate } from "./format";

let fontsReady = false;

/** Embeds the brand fonts (Inter for text, Poppins for titles) in every PDF. */
export function registerFonts() {
  if (fontsReady) return;
  const file = (pkg: string, name: string) =>
    path.join(process.cwd(), "node_modules", "@fontsource", pkg, "files", name);
  Font.register({
    family: "Inter",
    fonts: [
      { src: file("inter", "inter-latin-400-normal.woff"), fontWeight: 400 },
      { src: file("inter", "inter-latin-700-normal.woff"), fontWeight: 700 },
    ],
  });
  Font.register({
    family: "Poppins",
    fonts: [
      {
        src: file("poppins", "poppins-latin-700-normal.woff"),
        fontWeight: 700,
      },
    ],
  });
  // Keep words whole: French hyphenation by syllable is not supported.
  Font.registerHyphenationCallback((word) => [word]);
  fontsReady = true;
}

export async function renderCvPdf(
  profile: CvProfile,
  template: CvTemplate,
): Promise<Buffer> {
  registerFonts();
  return renderToBuffer(<CvDocument profile={profile} template={template} />);
}
