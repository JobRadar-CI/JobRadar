import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyzeCv } from "@/lib/cv/analyze";
import { parseCvText } from "@/lib/cv/parse-text";
import { CV_TEMPLATES } from "@/lib/cv/pdf/format";
import { renderCvPdf } from "@/lib/cv/pdf/render";
import { readCvText } from "@/lib/cv/read-file";
import { rewriteCv } from "@/lib/cv/rewrite";

const text = readFileSync("tests/fixtures/cv-aya.txt", "utf8");
const original = parseCvText(text);
const analysis = analyzeCv({
  profile: original,
  text,
  pages: 1,
  source: "pdf",
  now: "2026-12",
});
const { profile } = rewriteCv({
  original,
  analysis,
  answers: { "metric-1": "100 à 200", "target-role": "Responsable logistique" },
  now: "2026-12",
});

describe("renderCvPdf", () => {
  for (const template of CV_TEMPLATES) {
    it(`${template}: one page, selectable text, accents kept`, async () => {
      const pdf = await renderCvPdf(profile, template);
      expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
      mkdirSync("test-results", { recursive: true });
      writeFileSync(`test-results/cv-${template}.pdf`, pdf);

      // Read it back like a recruiter's software would.
      const read = await readCvText("pdf", new Uint8Array(pdf));
      expect(read.pages).toBe(1);
      expect(read.text).toContain("Aya Koné");
      expect(read.text).toContain("Responsable entrepôt");
      expect(read.text).toContain(
        "Commandes traitées par jour en moyenne : 100 à 200",
      );
      expect(parseCvText(read.text).experiences.length).toBeGreaterThanOrEqual(
        2,
      );
    }, 30_000);
  }
});
