import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { analyzeCv } from "@/lib/cv/analyze";
import { parseCvText } from "@/lib/cv/parse-text";
import {
  isPremiumTemplate,
  SECTION_ORDER,
  CV_TEMPLATES,
} from "@/lib/cv/pdf/format";
import { rewriteCv } from "@/lib/cv/rewrite";
import { emptyCvProfile } from "@/lib/cv/schema";
import { improvementTips, newShareToken, shareExpiry } from "@/lib/cv/space";

const text = readFileSync("tests/fixtures/cv-aya.txt", "utf8");
const original = parseCvText(text);
const analysis = analyzeCv({
  profile: original,
  text,
  pages: 1,
  source: "pdf",
  now: "2026-12",
});

describe("improvement tips", () => {
  test("each missed criterion points to the matching question of Radar", () => {
    const tips = improvementTips(original, analysis.questions, {
      now: "2026-12",
    });
    expect(tips.length).toBeGreaterThan(0);
    const metrics = tips.find((t) => t.id === "metrics");
    expect(metrics?.label).toMatch(/^Ajoute un chiffre à ton poste chez /);
    expect(metrics?.href).toMatch(
      /^\/onboarding\/questions\?q=metric-\d&depuis=cv$/,
    );
    // Biggest wins first.
    expect(tips.map((t) => t.points)).toEqual(
      [...tips.map((t) => t.points)].sort((a, b) => b - a),
    );
  });

  test("a CV edited by hand goes to the editor, not to the questions", () => {
    const tips = improvementTips(original, analysis.questions, {
      userEdited: true,
      now: "2026-12",
    });
    expect(tips.every((t) => !t.href.includes("questions"))).toBe(true);
  });

  test("answering the questions removes tips", () => {
    const { profile } = rewriteCv({
      original,
      analysis,
      answers: Object.fromEntries(
        analysis.questions.map((q) => [q.id, q.quickReplies[0] ?? "Oui"]),
      ),
      now: "2026-12",
    });
    const before = improvementTips(original, analysis.questions, {
      now: "2026-12",
    });
    const after = improvementTips(profile, analysis.questions, {
      now: "2026-12",
    });
    const total = (list: typeof before) =>
      list.reduce((s, t) => s + t.points, 0);
    expect(total(after)).toBeLessThan(total(before));
  });

  test("an empty CV asks for everything, without crashing", () => {
    const tips = improvementTips(emptyCvProfile(), []);
    expect(tips.find((t) => t.id === "contact")?.href).toBe(
      "/profil/informations",
    );
  });
});

describe("templates", () => {
  test("first-job template puts education before experience", () => {
    const order = SECTION_ORDER.premier;
    expect(order.indexOf("formation")).toBeLessThan(
      order.indexOf("experience"),
    );
    expect(SECTION_ORDER.clair.indexOf("experience")).toBeLessThan(
      SECTION_ORDER.clair.indexOf("formation"),
    );
  });

  test("only Compact needs a pass", () => {
    expect(CV_TEMPLATES.filter(isPremiumTemplate)).toEqual(["compact"]);
  });
});

describe("share links", () => {
  test("tokens are long, random and URL-safe", () => {
    const a = newShareToken();
    const b = newShareToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(a).not.toBe(b);
  });

  test("a link lasts 7 days", () => {
    const now = new Date("2026-12-14T10:00:00Z");
    expect(shareExpiry(now).toISOString()).toBe("2026-12-21T10:00:00.000Z");
  });
});

describe("CV reader", () => {
  test("page numbers are not read as content", () => {
    const p = parseCvText(
      "Aya Koné\nLANGUES\nFrançais (courant)\nAnglais (intermédiaire)\n1 of 1\nPage 2 sur 3",
    );
    expect(p.languages.join(" ")).not.toMatch(/of|sur/);
  });
});
