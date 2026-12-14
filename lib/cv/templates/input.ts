import { z } from "zod";
import type { CvProfile } from "../schema";
import type { LayoutInput } from "./layout";
import { getTemplate, templateOrder } from "./manifest";
import { orderSections, SECTION_IDS } from "./sections";
import { cvStyleSchema, parseStyle, resolveStyle } from "./style";

/** Everything the layout needs, from what is stored on a cv_documents row. */
export type CvLook = {
  template?: string | null;
  style?: unknown;
  sectionOrder?: readonly string[] | null;
  hiddenSections?: readonly string[] | null;
};

export function layoutInput(
  profile: CvProfile,
  look: CvLook,
  photo?: string | Buffer | null,
): LayoutInput {
  const template = getTemplate(look.template);
  const style = resolveStyle(
    template.defaultStyle,
    parseStyle(look.style),
    template.photo,
  );
  return {
    profile,
    template,
    style,
    sections: orderSections(
      templateOrder(template),
      look.sectionOrder,
      look.hiddenSections ?? [],
    ),
    photo: style.photo ? (photo ?? null) : null,
  };
}

const lookSchema = z.object({
  template: z.string().max(40).nullable().optional(),
  style: cvStyleSchema.optional(),
  sectionOrder: z.array(z.enum(SECTION_IDS)).max(20).nullable().optional(),
  hiddenSections: z.array(z.enum(SECTION_IDS)).max(20).nullable().optional(),
});

/** The look sent by the editor in a download link (unsaved changes, demo account). */
export function parseLookParam(raw: string | null): CvLook | null {
  if (!raw || raw.length > 2000) return null;
  try {
    const parsed = lookSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export const lookParam = (look: CvLook) =>
  encodeURIComponent(
    JSON.stringify({
      template: look.template ?? null,
      style: look.style ?? {},
      sectionOrder: look.sectionOrder ?? null,
      hiddenSections: look.hiddenSections ?? [],
    }),
  );
