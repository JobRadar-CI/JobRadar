import { describe, expect, it } from "vitest";
import { recruiterChip, statusChip } from "@/lib/applications/display";
import {
  byScore,
  toCandidate,
  type Candidate,
} from "@/lib/recruiters/candidates";
import {
  checkInterviewDate,
  filterStages,
  interviewSchema,
  templateText,
} from "@/lib/recruiters/pipeline";

const now = new Date("2027-01-10T10:00:00Z");

describe("candidate status mirrored from the recruiter", () => {
  const base = {
    status: "sent" as const,
    nextReminderAt: null,
    channel: "jobradar" as const,
  };
  it("follows the pipeline", () => {
    expect(recruiterChip({ ...base, recruiterStage: "new" })?.label).toBe(
      "Envoyée via JobRadar",
    );
    expect(
      recruiterChip({
        ...base,
        recruiterStage: "new",
        recruiterSeenAt: now.toISOString(),
      })?.label,
    ).toBe("Vue par le recruteur");
    expect(recruiterChip({ ...base, recruiterStage: "interview" })?.label).toBe(
      "Entretien proposé",
    );
    expect(recruiterChip({ ...base, recruiterStage: "rejected" })?.label).toBe(
      "Non retenue",
    );
    expect(recruiterChip({ ...base, recruiterStage: "hired" })?.label).toBe(
      "Embauche confirmée",
    );
  });
  it("leaves applications sent by the candidate alone", () => {
    expect(recruiterChip({ status: "sent", nextReminderAt: null })).toBeNull();
    expect(
      statusChip({ status: "sent", nextReminderAt: null }, now).label,
    ).toBe("Envoyée");
  });
});

describe("pipeline", () => {
  it("filters by stage", () => {
    expect(filterStages("offre")).toEqual(["offer", "hired"]);
    expect(filterStages("tous")).toBeNull();
    expect(filterStages("n’importe quoi")).toBeNull();
  });

  it("checks the interview date and place", () => {
    const ok = interviewSchema.safeParse({
      at: "2027-01-12T10:30",
      place: "Plateau",
    });
    expect(ok.success).toBe(true);
    if (!ok.success) return;
    expect(ok.data.at.toISOString()).toBe("2027-01-12T10:30:00.000Z");
    expect(checkInterviewDate(ok.data.at, now)).toBeNull();
    expect(checkInterviewDate(new Date("2027-01-09T10:00:00Z"), now)).toMatch(
      /à venir/,
    );
    expect(checkInterviewDate(new Date("2027-06-01T10:00:00Z"), now)).toMatch(
      /3 prochains mois/,
    );
    expect(
      interviewSchema.safeParse({ at: "demain", place: "Plateau" }).success,
    ).toBe(false);
    expect(
      interviewSchema.safeParse({ at: "2027-01-12T10:30", place: "" }).success,
    ).toBe(false);
  });

  it("writes polite templates with the first name, date and place", () => {
    const ctx = {
      candidate: "Awa Diallo",
      job: "Magasinier",
      company: "Lagune Distribution",
      interviewAt: new Date("2027-01-12T10:30:00Z"),
      interviewPlace: "Yopougon, porte 2",
    };
    const invite = templateText("interview", ctx);
    expect(invite).toContain("Bonjour Awa,");
    expect(invite).toContain("10:30");
    expect(invite).toContain("Yopougon, porte 2");
    expect(templateText("rejection", ctx)).toContain(
      "ne pouvons pas y donner suite",
    );
    expect(templateText("free", { ...ctx, candidate: null })).toMatch(
      /^Bonjour,/,
    );
  });
});

describe("candidates sorted by score", () => {
  const job = {
    id: "j",
    title: "Magasinier",
    city: "Abidjan · Yopougon",
    contract_type: "CDI",
    experience_level: null,
    published_at: "2027-01-08T10:00:00Z",
    skills: ["Gestion des stocks", "Inventaire"],
  };
  const row = (id: string, similarity: number | null, city: string) => ({
    id,
    job_id: "j",
    status: "new",
    candidate_name: `Candidat ${id}`,
    candidate_email: null,
    candidate_phone: null,
    candidate_city: city,
    cv: {
      identity: { fullName: `Candidat ${id}`, email: null, phone: null, city },
      headline: "Magasinier",
      summary: null,
      experiences: [],
      education: [],
      skills: ["Gestion des stocks"],
      languages: [],
      certifications: [],
    },
    match_profile: {
      city,
      mobility: "abidjan",
      targetRoles: ["Magasinier"],
      contracts: ["CDI"],
      yearsExperience: 3,
    },
    similarity,
    cover_letter: null,
    answers: [{ question: "Quand ?", answer: "Lundi" }, { bad: true }],
    note: null,
    interview_at: null,
    interview_place: null,
    seen_at: null,
    shared_at: `2027-01-0${id}T10:00:00Z`,
    status_changed_at: "2027-01-09T10:00:00Z",
  });

  it("scores like the candidate saw it and keeps only valid answers", () => {
    const c = toCandidate(row("1", 0.85, "Abidjan · Yopougon"), job, now);
    expect(c.score).toBeGreaterThan(60);
    expect(c.answers).toEqual([{ question: "Quand ?", answer: "Lundi" }]);
    expect(c.cv?.headline).toBe("Magasinier");
  });

  it("puts the best match first and unscored candidates last", () => {
    const list: Candidate[] = [
      toCandidate(row("1", null, "Abidjan"), job, now),
      toCandidate(row("2", 0.4, "Bouaké"), job, now),
      toCandidate(row("3", 0.9, "Abidjan · Yopougon"), job, now),
    ].sort(byScore);
    expect(list.map((c) => c.id)).toEqual(["3", "2", "1"]);
  });
});

describe("reasons written for the recruiter", () => {
  it("states facts, not advice to the candidate", async () => {
    const { recruiterReasons } = await import("@/lib/recruiters/candidates");
    const reasons = recruiterReasons(
      {
        headline: "Magasinier",
        city: "Bouaké",
        mobility: null,
        targetRoles: ["Magasinier"],
        yearsExperience: 2,
        contracts: ["CDD"],
        skills: ["Préparation de commandes", "gestion des stocks"],
      },
      {
        id: "j",
        title: "Magasinier",
        city: "Abidjan · Yopougon",
        contract_type: "CDI",
        experience_level: null,
        published_at: null,
        skills: ["Gestion des stocks", "Inventaire"],
      },
    );
    expect(reasons.map((r) => r.text)).toEqual([
      "Compétences demandées : 1 sur 2 (Gestion des stocks)",
      "Non mentionné dans le CV : Inventaire",
      "Habite à Bouaké (poste à Abidjan · Yopougon)",
      "2 ans d’expérience",
      "Cherche : CDD",
    ]);
    expect(reasons.some((r) => /\btu\b|\bton\b/.test(r.text))).toBe(false);
  });
});
