import type { CvProfile } from "../schema";
import { layoutInput, type CvLook } from "../templates/input";
import { renderFitted } from "../templates/pdf";

/**
 * The CV as a PDF, with one of the 20 templates and the user's style (M3). Same engine
 * as the on-screen preview. `pages` > 1 with « Tenir sur une page » means it did not fit.
 */
export async function renderCvPdfWithInfo(
  profile: CvProfile,
  look: CvLook = {},
  photo?: Buffer | null,
) {
  return renderFitted(layoutInput(profile, look, photo));
}

export async function renderCvPdf(
  profile: CvProfile,
  look: CvLook | string = {},
  photo?: Buffer | null,
): Promise<Buffer> {
  const l = typeof look === "string" ? { template: look } : look;
  return (await renderCvPdfWithInfo(profile, l, photo)).pdf;
}
