import { describe, expect, it } from "vitest";
import { buildReport, scrub } from "@/lib/observability/report";
import { contentSecurityPolicy, securityHeaders } from "@/lib/security/headers";
import { RATE_LIMITS } from "@/lib/security/rate-limit";

describe("security headers", () => {
  it("production policy blocks framing, plugins and other origins", () => {
    const csp = contentSecurityPolicy({ dev: false });
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("upgrade-insecure-requests");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toContain("fonts.googleapis.com");
  });

  it("dev policy allows hot reload only in dev", () => {
    expect(contentSecurityPolicy({ dev: true })).toContain("'unsafe-eval'");
  });

  it("the demo exception only adds Google Fonts", () => {
    const csp = contentSecurityPolicy({
      dev: false,
      extraStyle: ["https://fonts.googleapis.com"],
      extraFont: ["https://fonts.gstatic.com"],
    });
    expect(csp).toContain(
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    );
    expect(csp).toContain("font-src 'self' data: https://fonts.gstatic.com");
  });

  it("HSTS only in production, nosniff everywhere", () => {
    const keys = (dev: boolean) => securityHeaders(dev).map((h) => h.key);
    expect(keys(false)).toContain("Strict-Transport-Security");
    expect(keys(true)).not.toContain("Strict-Transport-Security");
    expect(keys(true)).toContain("X-Content-Type-Options");
    expect(keys(false)).toContain("Referrer-Policy");
  });
});

describe("error reports", () => {
  it("remove e-mails, phone numbers, ids and tokens", () => {
    const text = scrub(
      "fail for awa@exemple.ci +225 07 08 09 10 11 user 3f2a1b4c-1d2e-4f50-9a8b-7c6d5e4f3a2b Bearer abc.def",
    );
    expect(text).not.toContain("awa@");
    expect(text).not.toContain("07 08 09");
    expect(text).not.toContain("3f2a1b4c");
    expect(text).not.toContain("abc.def");
    expect(text).toContain("[email]");
  });

  it("keeps only the path and a short message", () => {
    const report = buildReport(
      new Error("x".repeat(1000)),
      "render GET /offres/1?q=awa@exemple.ci",
    );
    expect(report.where).toBe("render GET /offres/1");
    expect(report.message.length).toBe(300);
  });
});

describe("rate limits", () => {
  it("stay generous enough for normal use", () => {
    expect(RATE_LIMITS.agent.max).toBeGreaterThanOrEqual(10);
    expect(RATE_LIMITS.cv_upload.max).toBeGreaterThanOrEqual(5);
    for (const { windowSeconds } of Object.values(RATE_LIMITS)) {
      expect(windowSeconds).toBeGreaterThanOrEqual(10);
      expect(windowSeconds).toBeLessThanOrEqual(86400);
    }
  });
});
