import { describe, expect, it } from "vitest";
import {
  DEMO_DEFAULT_EMAIL,
  demoAccount,
  isDemoEmail,
} from "@/lib/demo/config";
import { DEMO_CV_TEXT, DEMO_PROFILE } from "@/lib/demo/data";
import { parseCvText } from "@/lib/cv/parse-text";
import { analyzeCv } from "@/lib/cv/analyze";

const env = { DEMO_ACCOUNT_PASSWORD: "x".repeat(24) };

describe("demo account", () => {
  it("is off without a long password", () => {
    expect(demoAccount({})).toBeNull();
    expect(demoAccount({ DEMO_ACCOUNT_PASSWORD: "court" })).toBeNull();
    expect(demoAccount(env)?.email).toBe(DEMO_DEFAULT_EMAIL);
  });

  it("recognises only the demo e-mail", () => {
    expect(isDemoEmail(DEMO_DEFAULT_EMAIL.toUpperCase(), env)).toBe(true);
    expect(isDemoEmail("aya@exemple.ci", env)).toBe(false);
    expect(isDemoEmail(DEMO_DEFAULT_EMAIL, {})).toBe(false);
    expect(isDemoEmail(undefined, env)).toBe(false);
  });

  it("uses only fictional contact data", () => {
    expect(DEMO_CV_TEXT).not.toMatch(/\+225|0[1-9](?:[\s.]?\d{2}){4}/);
    for (const email of DEMO_CV_TEXT.match(/[\w.+-]+@[\w.-]+/g) ?? []) {
      expect(email.endsWith("@exemple.ci")).toBe(true);
    }
    expect(DEMO_PROFILE.full_name).toContain("démo");
  });

  it("gives a readable CV with experiences and questions", () => {
    const profile = parseCvText(DEMO_CV_TEXT);
    const analysis = analyzeCv({
      profile,
      text: DEMO_CV_TEXT,
      pages: 1,
      source: "pdf",
    });
    expect(profile.experiences.length).toBeGreaterThanOrEqual(2);
    expect(analysis.score).toBeGreaterThan(0);
    expect(analysis.questions.length).toBeGreaterThanOrEqual(5);
  });
});

describe("demo CV (single source for the home page and the demo account)", () => {
  it("gives the same scores every time, and the rewrite improves the CV", async () => {
    const { buildDemoCv } = await import("@/lib/demo/cv");
    const a = await buildDemoCv();
    const b = await buildDemoCv();
    expect(a.scoreBefore).toBe(b.scoreBefore);
    expect(a.scoreAfter).toBe(b.scoreAfter);
    expect(a.scoreAfter).toBeGreaterThan(a.scoreBefore);
  });
});
