import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  daysAgoLabel,
  needsFollowUp,
  reminderFor,
  statusChip,
} from "@/lib/applications/display";
import { applicationDraftsSchema } from "@/lib/applications/schema";
import {
  bestResult,
  listFr,
  matchedSkills,
  tailorCv,
  writeDrafts,
} from "@/lib/applications/writer";
import { parseCvText } from "@/lib/cv/parse-text";

const cv = parseCvText(readFileSync("tests/fixtures/cv-aya.txt", "utf8"));
const job = {
  title: "Responsable entrepôt",
  company: "Savane Distribution",
  city: "Abidjan · Yopougon",
  skills: ["SAP", "Excel", "Encadrement d’équipe", "CACES"],
};
const NOW = new Date("2026-12-16T10:00:00Z");

describe("tailorCv", () => {
  it("reorders without adding or removing anything", () => {
    const { profile, highlights } = tailorCv(cv, job);
    expect([...profile.skills].sort()).toEqual([...cv.skills].sort());
    expect(profile.experiences.map((e) => [...e.bullets].sort())).toEqual(
      cv.experiences.map((e) => [...e.bullets].sort()),
    );
    expect(profile.experiences.map((e) => e.title)).toEqual(
      cv.experiences.map((e) => e.title),
    );
    // Skills asked by the offer come first.
    const matched = matchedSkills(cv, job);
    expect(matched.length).toBeGreaterThan(0);
    expect(profile.skills[0]).toMatch(/SAP|Excel/);
    expect(highlights[0]).toContain("mis en avant");
  });
});

describe("writeDrafts", () => {
  const drafts = writeDrafts(cv, job, "2026-12");

  it("produces every version, valid for storage", () => {
    expect(applicationDraftsSchema.safeParse(drafts).success).toBe(true);
    for (const letter of Object.values(drafts.letters)) {
      expect(letter).toContain("Madame, Monsieur,");
      expect(letter).toContain("Responsable entrepôt");
      expect(letter).toContain("Aya Koné");
    }
    expect(drafts.letters.court.length).toBeLessThan(
      drafts.letters.formel.length,
    );
    expect(drafts.whatsapp).toContain("Savane Distribution");
    expect(drafts.email.subject).toBe(
      "Candidature Responsable entrepôt – Aya Koné",
    );
    expect(drafts.email.body).toContain("pièce jointe");
    expect(drafts.followUp).toContain("revenir vers vous");
  });

  it("only cites facts from the CV", () => {
    // Aya's original CV has no figure: none is made up.
    expect(bestResult(cv)).toBeNull();
    // Only figures from the CV: years of its dates and years of experience.
    const figures = drafts.letters.standard.match(/\d+/g) ?? [];
    expect(figures.every((n) => /^20\d\d$/.test(n) || Number(n) < 40)).toBe(
      true,
    );
    // Once she gives one (answers to Radar's questions), it is quoted as is.
    const withFigure = {
      ...cv,
      experiences: cv.experiences.map((e, i) =>
        i === 0
          ? {
              ...e,
              bullets: [...e.bullets, "150 commandes préparées par jour"],
            }
          : e,
      ),
    };
    expect(bestResult(withFigure)).toBe("150 commandes préparées par jour");
    expect(writeDrafts(withFigure, job, "2026-12").letters.standard).toContain(
      "150 commandes préparées par jour",
    );
    // CACES is asked by the offer but missing from the CV: never claimed…
    expect(drafts.letters.standard).not.toContain("CACES");
    expect(drafts.whatsapp).not.toContain("CACES");
    // …only suggested as something to mention if true.
    expect(drafts.tips.join(" ")).toContain("CACES");
    expect(drafts.tips.at(-1)).toContain("5 jours");
  });

  it("works with an almost empty CV", () => {
    const empty = parseCvText("Kouassi Ama\nama@exemple.ci");
    const d = writeDrafts(empty, { ...job, company: null });
    expect(d.letters.standard).toContain("Madame, Monsieur,");
    expect(d.letters.standard).not.toContain("undefined");
    expect(d.letters.standard).not.toContain("null");
  });

  it("lists in French", () => {
    expect(listFr(["SAP"])).toBe("SAP");
    expect(listFr(["SAP", "Excel"])).toBe("SAP et Excel");
    expect(listFr(["SAP", "Excel", "Word"])).toBe("SAP, Excel et Word");
  });
});

describe("application statuses", () => {
  it("asks for a follow-up when the reminder is due", () => {
    const due = {
      status: "sent" as const,
      nextReminderAt: "2026-12-15T10:00:00Z",
    };
    const later = {
      status: "sent" as const,
      nextReminderAt: "2026-12-20T10:00:00Z",
    };
    expect(needsFollowUp(due, NOW)).toBe(true);
    expect(statusChip(due, NOW)).toEqual({ label: "À relancer", tone: "warn" });
    expect(statusChip(later, NOW)).toEqual({ label: "Envoyée", tone: "mint" });
    expect(
      statusChip({ status: "interview", nextReminderAt: null }, NOW).label,
    ).toBe("Entretien");
    expect(
      statusChip({ status: "rejected", nextReminderAt: null }, NOW).label,
    ).toBe("Non retenue");
  });

  it("sets reminders: 5 days after applying, 7 after a follow-up", () => {
    expect(reminderFor("sent", NOW)).toBe("2026-12-21T10:00:00.000Z");
    expect(reminderFor("followed_up", NOW)).toBe("2026-12-23T10:00:00.000Z");
    expect(reminderFor("interview", NOW)).toBeNull();
  });

  it("says when", () => {
    expect(daysAgoLabel("2026-12-16T08:00:00Z", NOW)).toBe("aujourd’hui");
    expect(daysAgoLabel("2026-12-15T08:00:00Z", NOW)).toBe("hier");
    expect(daysAgoLabel("2026-12-09T08:00:00Z", NOW)).toBe("il y a 7 j");
  });
});
