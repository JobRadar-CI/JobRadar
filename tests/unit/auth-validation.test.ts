import { phoneOtpChannel } from "@/lib/supabase/env";
import { describe, expect, it } from "vitest";
import {
  normalizeIvorianPhone,
  requestCodeSchema,
  safeNextPath,
} from "@/lib/validation/auth";
import { authErrorMessage } from "@/lib/auth/errors";

describe("normalizeIvorianPhone", () => {
  it.each([
    ["07 08 12 34 56", "+2250708123456"],
    ["0708123456", "+2250708123456"],
    ["+225 07 08 12 34 56", "+2250708123456"],
    ["00225 05-55-12-34-56", "+2250555123456"],
    ["2250102030405", "+2250102030405"],
  ])("normalises %s", (input, expected) => {
    expect(normalizeIvorianPhone(input)).toBe(expected);
  });

  it.each(["0708", "07081234567", "+33612345678", "0208123456", "abc"])(
    "rejects %s",
    (input) => {
      expect(normalizeIvorianPhone(input)).toBeNull();
    },
  );
});

describe("safeNextPath", () => {
  it("keeps same-site paths", () => {
    expect(safeNextPath("/offres/12")).toBe("/offres/12");
  });
  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    42,
    null,
  ])("rejects %s", (input) => {
    expect(safeNextPath(input)).toBe("/accueil");
  });
});

describe("requestCodeSchema", () => {
  it("requires the AI consent on sign-up", () => {
    const result = requestCodeSchema.safeParse({
      mode: "signup",
      channel: "email",
      fullName: "Aya Koné",
      contact: "aya@exemple.ci",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["consent"]);
  });

  it("accepts a complete sign-up", () => {
    expect(
      requestCodeSchema.safeParse({
        mode: "signup",
        channel: "email",
        fullName: "Aya Koné",
        contact: "aya@exemple.ci",
        consent: "on",
      }).success,
    ).toBe(true);
  });

  it("does not ask for a name to sign in", () => {
    expect(
      requestCodeSchema.safeParse({
        mode: "login",
        channel: "email",
        contact: "aya@exemple.ci",
      }).success,
    ).toBe(true);
  });
});

describe("authErrorMessage", () => {
  it("never leaks the raw error", () => {
    expect(
      authErrorMessage({ message: "db connection refused at 10.0.0.1" }),
    ).toBe("Un problème est survenu. Réessaie dans un instant.");
  });
  it("explains rate limits", () => {
    expect(authErrorMessage({ status: 429 })).toMatch(/Patiente/);
  });
});

describe("phoneOtpChannel", () => {
  it("sends by SMS unless WhatsApp is asked for", () => {
    expect(phoneOtpChannel({})).toBe("sms");
    expect(phoneOtpChannel({ AUTH_PHONE_CHANNEL: "other" })).toBe("sms");
    expect(phoneOtpChannel({ AUTH_PHONE_CHANNEL: "whatsapp" })).toBe(
      "whatsapp",
    );
  });
});
