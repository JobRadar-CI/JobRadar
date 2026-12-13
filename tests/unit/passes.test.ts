import { describe, expect, it } from "vitest";
import {
  comparisonRows,
  daysLeft,
  defaultPlan,
  maskPhone,
  returnPath,
  type PlanOffer,
} from "@/lib/payments/billing";
import { isPaywallContext, passHref } from "@/lib/payments/paywall";
import { receiptNumber } from "@/lib/payments/receipt";

const plan = (
  code: string,
  amountFcfa: number,
  features: [string, string][],
  highlight = false,
): PlanOffer => ({
  code: code as PlanOffer["code"],
  name: code,
  amountFcfa,
  durationDays: amountFcfa ? 7 : null,
  limits: {},
  tagline: null,
  features: features.map(([label, value]) => ({ label, value })),
  highlight,
});

describe("passes page", () => {
  const offers = [
    plan("free", 0, [["Lettres", "3 / mois"]]),
    plan("week", 1000, [
      ["Lettres", "Illimitées"],
      ["CV adapté", "oui"],
    ]),
    plan(
      "month",
      3000,
      [
        ["Lettres", "Illimitées"],
        ["CV adapté", "oui"],
        ["Entretien", "oui"],
      ],
      true,
    ),
  ];

  it("builds the comparison table for any number of plans", () => {
    expect(comparisonRows(offers)).toEqual([
      { label: "Lettres", cells: ["3 / mois", "Illimitées", "Illimitées"] },
      { label: "CV adapté", cells: [null, "oui", "oui"] },
      { label: "Entretien", cells: [null, null, "oui"] },
    ]);
    expect(comparisonRows([offers[0]])).toHaveLength(1);
  });

  it("selects the highlighted plan first, else the cheapest paid one", () => {
    expect(defaultPlan(offers)?.code).toBe("month");
    expect(defaultPlan(offers.slice(0, 2))?.code).toBe("week");
    expect(defaultPlan([offers[0]])).toBeNull();
  });

  it("counts the days left of a pass", () => {
    const now = new Date("2026-12-13T10:00:00Z");
    expect(daysLeft(new Date("2026-12-20T10:00:00Z"), now)).toBe(7);
    expect(daysLeft(new Date("2026-12-13T11:00:00Z"), now)).toBe(1);
    expect(daysLeft(new Date("2026-12-12T10:00:00Z"), now)).toBe(0);
  });

  it("only goes back to an internal page", () => {
    expect(returnPath("/offres/abc?x=1")).toBe("/offres/abc?x=1");
    expect(returnPath("https://evil.example")).toBe("/profil");
    expect(returnPath("//evil.example")).toBe("/profil");
    expect(returnPath("/profil/abonnement/resultat")).toBe("/profil");
    expect(returnPath(undefined, "")).toBe("");
  });

  it("masks the phone number", () => {
    expect(maskPhone("+2250701020304")).toBe("+225 07 •• •• •• 04");
    expect(maskPhone("0701020304")).toBe("+225 07 •• •• •• 04");
    expect(maskPhone(null)).toBeNull();
  });

  it("links each paywall to the passes page and back", () => {
    expect(isPaywallContext("lettres")).toBe(true);
    expect(isPaywallContext("autre")).toBe(false);
    expect(passHref("lettres", "/offres/abc", "week")).toBe(
      "/profil/abonnement?limite=lettres&depuis=%2Foffres%2Fabc&plan=week#choisir",
    );
  });

  it("numbers receipts", () => {
    expect(receiptNumber(42)).toBe("JR-000042");
  });
});
