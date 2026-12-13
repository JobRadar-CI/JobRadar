import { describe, expect, it } from "vitest";
import {
  citiesLabel,
  dashboardHeadline,
  groupSameOffers,
} from "@/lib/matching/group";
import { hideFab } from "@/lib/ui/fab";

const job = (
  title: string,
  company: string | null,
  city: string,
  score: number,
) => ({
  title,
  company,
  city,
  score,
  otherCities: [] as string[],
});

describe("groupSameOffers", () => {
  it("merges same title + company and lists the other cities", () => {
    const out = groupSameOffers([
      job(
        "Gestionnaire des stocks",
        "Savane Distribution",
        "Abidjan · Abobo",
        92,
      ),
      job("Responsable entrepôt", "Lagune Logistique", "Bouaké", 77),
      job("Gestionnaire des Stocks", "Savane Distribution", "Korhogo", 74),
    ]);
    expect(out).toHaveLength(2);
    expect(out[0].score).toBe(92);
    expect(citiesLabel(out[0])).toBe("2 villes : Abobo, Korhogo");
    expect(citiesLabel(out[1])).toBe("Bouaké");
  });

  it("never groups offers without a company", () => {
    const out = groupSameOffers([
      job("Vendeur", null, "Abidjan", 50),
      job("Vendeur", null, "Bouaké", 40),
    ]);
    expect(out).toHaveLength(2);
  });

  it("does not modify its input", () => {
    const input = [job("A", "B", "Abidjan", 1), job("A", "B", "Bouaké", 1)];
    groupSameOffers(input);
    expect(input[0].otherCities).toEqual([]);
  });
});

describe("dashboardHeadline", () => {
  it("counts exactly the listed cards", () => {
    expect(dashboardHeadline(3, 3)).toBe("3 nouvelles offres pour toi");
    expect(dashboardHeadline(3, 2)).toBe("3 offres pour toi aujourd’hui");
    expect(dashboardHeadline(1, 1)).toBe("1 nouvelle offre pour toi");
    expect(dashboardHeadline(0, 0)).toBe("Bienvenue sur JobRadar");
  });
});

describe("hideFab", () => {
  it("hides the Radar button where it would cover the main action", () => {
    for (const p of [
      "/offres/abc",
      "/candidatures/abc/preparer",
      "/candidatures/abc/entretien",
      "/radar",
      "/profil/abonnement",
      "/onboarding/cv",
    ])
      expect(hideFab(p), p).toBe(true);
    for (const p of [
      "/accueil",
      "/offres",
      "/candidatures",
      "/profil",
      "/notifications",
    ])
      expect(hideFab(p), p).toBe(false);
  });
});
