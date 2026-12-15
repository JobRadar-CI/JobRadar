import { describe, expect, it } from "vitest";
import { enrichByRules, SCAM_SIGNALS } from "@/lib/jobs/enrich";
import {
  jobErrorMessage,
  jobStepSchemas,
  jobText,
  parseJobForm,
} from "@/lib/recruiters/jobs-schema";

const now = new Date("2027-01-10T10:00:00Z");
const valid = {
  title: "Magasinier",
  contractType: "CDI",
  city: "Abidjan",
  workMode: "on_site",
  salaryMin: "150 000",
  salaryMax: "200000",
  description:
    "Réception, rangement et inventaire du stock de l’entrepôt de Yopougon, en équipe de cinq.",
  missions: "Réception\nInventaires",
  requirements: "",
  skills: "Gestion des stocks\nExcel\nExcel",
  applyMode: "jobradar",
  applyEmail: "",
  applyUrl: "",
  questions: "Quand peux-tu commencer ?\n",
  deadline: "2027-02-01",
};

describe("recruiter offer form", () => {
  it("parses a complete offer", () => {
    const r = parseJobForm(valid, now);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.salaryMin).toBe(150000);
    expect(r.data.skills).toEqual(["Gestion des stocks", "Excel"]);
    expect(r.data.questions).toEqual(["Quand peux-tu commencer ?"]);
    expect(r.data.requirements).toBeNull();
    expect(r.data.deadline.toISOString().slice(0, 10)).toBe("2027-02-01");
  });

  it("points to the step and field in error", () => {
    const r = parseJobForm({ ...valid, description: "Trop court" }, now);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.step).toBe("details");
    expect(r.error.path[0]).toBe("description");
  });

  it("checks the salary range and the apply details", () => {
    expect(
      jobStepSchemas.details.safeParse({ ...valid, salaryMin: "300000" })
        .success,
    ).toBe(false);
    expect(
      jobStepSchemas.candidature.safeParse({
        ...valid,
        applyMode: "email",
        applyEmail: "rh",
      }).success,
    ).toBe(false);
    expect(
      jobStepSchemas.candidature.safeParse({
        ...valid,
        applyMode: "link",
        applyUrl: "http://site.ci",
      }).success,
    ).toBe(false);
    const email = parseJobForm(
      {
        ...valid,
        applyMode: "email",
        applyEmail: "RH@Ebene.ci",
        applyUrl: "https://x.ci",
      },
      now,
    );
    expect(email.ok && email.data.applyEmail).toBe("rh@ebene.ci");
    expect(email.ok && email.data.applyUrl).toBeNull();
  });

  it("keeps the deadline within 60 days", () => {
    expect(parseJobForm({ ...valid, deadline: "2027-06-01" }, now).ok).toBe(
      false,
    );
    expect(parseJobForm({ ...valid, deadline: "2027-01-09" }, now).ok).toBe(
      false,
    );
    const none = parseJobForm({ ...valid, deadline: "" }, now);
    expect(none.ok && none.data.deadline.toISOString().slice(0, 10)).toBe(
      "2027-02-09",
    );
  });

  it("allows an offer without salary", () => {
    expect(
      parseJobForm({ ...valid, salaryMin: "", salaryMax: "" }, now).ok,
    ).toBe(true);
  });
});

describe("fees check", () => {
  it("flags an offer asking candidates for money, like the database does", () => {
    const text = jobText({
      title: "Agent",
      description: "Poste d’agent de sécurité.",
      missions: null,
      requirements: "Frais de dossier de 10 000 FCFA à l’inscription.",
    });
    const r = enrichByRules({
      externalId: "x",
      title: "Agent",
      company: "Société",
      city: "Abidjan",
      country: "CI",
      contractType: null,
      salaryMin: null,
      salaryMax: null,
      currency: "XOF",
      description: text,
      skills: [],
      applyUrl: null,
      publishedAt: now,
      expiresAt: now,
    });
    expect(r.scamSignals).toContain(SCAM_SIGNALS.fees);
    expect(jobErrorMessage("job_fees")).toMatch(/interdit sur JobRadar/);
  });
});
