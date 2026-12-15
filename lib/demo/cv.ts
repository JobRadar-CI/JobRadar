import { analyzeCv } from "@/lib/cv/analyze";
import { demoExtractor } from "@/lib/cv/extractor";
import { rewriteCv, scoreAfter } from "@/lib/cv/rewrite";
import { DEMO_CV_TEXT, DEMO_PROFILE } from "./data";

/**
 * The demo CV, read, scored and rewritten exactly like an uploaded one (rules only,
 * no external service). Single source for the demo account (nightly reset) and the
 * sample conversation on the public home page, so both show the same scores.
 */
export async function buildDemoCv() {
  const structured = await demoExtractor.extract({ text: DEMO_CV_TEXT });
  const analysis = analyzeCv({
    profile: structured,
    text: DEMO_CV_TEXT,
    pages: 1,
    source: "pdf",
  });
  const { profile: improved, changes } = rewriteCv({
    original: structured,
    analysis,
    answers: {},
    account: {
      fullName: DEMO_PROFILE.full_name,
      city: DEMO_PROFILE.city,
      phone: null,
      email: null,
    },
  });
  return {
    structured,
    analysis,
    improved,
    changes,
    scoreBefore: analysis.score,
    scoreAfter: scoreAfter(improved),
  };
}
