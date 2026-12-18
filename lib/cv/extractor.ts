import { parseCvText } from "./parse-text";
import type { CvProfile } from "./schema";

/**
 * Turns a CV into a structured profile. The rules extractor reads the text with rules and
 * calls no external service. An AI extractor (Anthropic, structured outputs and vision
 * for photos) will implement the same interface once the provider and budget are
 * approved (CLAUDE.md §0).
 */
export interface CvExtractor {
  readonly name: "rules" | "anthropic";
  /** Can this extractor read a photo of a CV? */
  readonly readsImages: boolean;
  extract(input: { text: string }): Promise<CvProfile>;
}

export const rulesExtractor: CvExtractor = {
  name: "rules",
  readsImages: false,
  async extract({ text }) {
    return parseCvText(text);
  },
};

export function getCvExtractor(): CvExtractor {
  // Only the rules adapter exists for now; AI_PROVIDER will select the real one later.
  return rulesExtractor;
}
