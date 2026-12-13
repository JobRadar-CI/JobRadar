import { describe, expect, it } from "vitest";
import { profileFromForm } from "@/lib/cv/edit";
import { formatPhone, pdfFileName } from "@/lib/cv/pdf/format";
import type { CvProfile } from "@/lib/cv/schema";

const base: CvProfile = {
  identity: { fullName: "Aya Koné", email: null, phone: null, city: "Abidjan" },
  headline: "Responsable logistique",
  summary: null,
  experiences: [
    {
      title: "Chef d'équipe logistique",
      company: "Lagune Logistique",
      city: "Abidjan",
      start: "2021-03",
      end: null,
      current: true,
      bullets: ["Suivi des stocks"],
    },
    {
      title: "Assistante logistique",
      company: "Ébène Distribution",
      city: null,
      start: "2018-01",
      end: "2020-12",
      current: false,
      bullets: [],
    },
  ],
  education: [{ degree: "Licence en gestion", school: null, year: "2017" }],
  skills: ["SAP"],
  languages: ["Français"],
  certifications: [],
};

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
}

describe("profileFromForm", () => {
  it("applies edits, keeps dates and drops emptied lines", () => {
    const next = profileFromForm(
      base,
      form({
        fullName: "  Aya   Koné ",
        headline: "Responsable entrepôt",
        phone: "+225 07 08 12 34 56",
        "exp-0-title": "Chef d'équipe logistique",
        "exp-0-company": "Lagune Logistique",
        "exp-0-bullets":
          "• Suivi des stocks\n\n- Encadrement de 12 magasiniers\n",
        "exp-1-title": "",
        "edu-0-degree": "Licence en gestion",
        "edu-0-school": "Université Félix Houphouët-Boigny",
        skills: "SAP, Excel avancé; Gestion des stocks",
        languages: "Français (courant)\nAnglais (notions)",
        certifications: "",
      }),
    );
    expect(next).not.toBeNull();
    expect(next!.identity.fullName).toBe("Aya Koné");
    expect(next!.identity.city).toBeNull();
    expect(next!.headline).toBe("Responsable entrepôt");
    expect(next!.experiences).toHaveLength(1);
    expect(next!.experiences[0]).toMatchObject({
      start: "2021-03",
      current: true,
      city: null,
      bullets: ["Suivi des stocks", "Encadrement de 12 magasiniers"],
    });
    expect(next!.education[0]).toEqual({
      degree: "Licence en gestion",
      school: "Université Félix Houphouët-Boigny",
      year: "2017",
    });
    expect(next!.skills).toEqual(["SAP", "Excel avancé", "Gestion des stocks"]);
    expect(next!.languages).toEqual([
      "Français (courant)",
      "Anglais (notions)",
    ]);
  });

  it("refuses text that does not fit the CV schema", () => {
    expect(
      profileFromForm(base, form({ fullName: "x".repeat(500) })),
    ).toBeNull();
  });
});

describe("PDF helpers", () => {
  it("formats Ivorian numbers and keeps others", () => {
    expect(formatPhone("+2250708123456")).toBe("+225 07 08 12 34 56");
    expect(formatPhone("+33 6 12 34 56 78")).toBe("+33 6 12 34 56 78");
  });

  it("builds an ASCII file name", () => {
    expect(pdfFileName("Aya Koné")).toBe("CV-Aya-Kone.pdf");
    expect(pdfFileName("  N'Guessan Éric ")).toBe("CV-N-Guessan-Eric.pdf");
    expect(pdfFileName(null)).toBe("CV-JobRadar.pdf");
  });
});
