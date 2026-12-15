import { describe, expect, it } from "vitest";
import {
  companyRegistrationSchema,
  registrationError,
  sniffImage,
  websiteSchema,
} from "@/lib/recruiters/schema";

const valid = {
  fullName: "Bintou Traoré",
  phone: "07 08 12 34 56",
  jobTitle: "DRH",
  name: "Ébène Distribution",
  sector: "Commerce et distribution",
  size: "11-50",
  city: "Abidjan",
  website: "ebene.ci",
  rccm: "",
};

describe("company registration", () => {
  it("normalises phone, website and empty optional fields", () => {
    const r = companyRegistrationSchema.parse(valid);
    expect(r.phone).toBe("+2250708123456");
    expect(r.website).toBe("https://ebene.ci");
    expect(r.rccm).toBeNull();
    expect(r.jobTitle).toBe("DRH");
  });

  it("accepts a form without phone or website", () => {
    const r = companyRegistrationSchema.parse({
      ...valid,
      phone: "",
      website: "",
    });
    expect(r.phone).toBeNull();
    expect(r.website).toBeNull();
  });

  it("points to the field in error", () => {
    const bad = companyRegistrationSchema.safeParse({ ...valid, sector: "" });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues[0]?.path[0]).toBe("sector");
    const phone = companyRegistrationSchema.safeParse({
      ...valid,
      phone: "12",
    });
    expect(phone.error?.issues[0]?.message).toMatch(/Numéro ivoirien/);
  });

  it("rejects a website without a domain", () => {
    expect(websiteSchema.safeParse("localhost").success).toBe(false);
    expect(websiteSchema.parse("https://www.ebene.ci/")).toBe(
      "https://www.ebene.ci",
    );
  });
});

describe("logo type", () => {
  it("is read from the file's bytes", () => {
    const png = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
    ]);
    const jpg = new Uint8Array([
      0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
    const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
    expect(sniffImage(png)).toBe("png");
    expect(sniffImage(jpg)).toBe("jpg");
    expect(sniffImage(webp)).toBe("webp");
    expect(
      sniffImage(new TextEncoder().encode("<svg onload=alert(1)>")),
    ).toBeNull();
    expect(sniffImage(new Uint8Array(3))).toBeNull();
  });
});

describe("registration errors", () => {
  it("explains the one-account-one-role rule", () => {
    expect(registrationError("candidate_account")).toMatch(
      /autre adresse e-mail/,
    );
    expect(registrationError("whatever")).toBe("Ça n’a pas marché. Réessaie.");
  });
});
