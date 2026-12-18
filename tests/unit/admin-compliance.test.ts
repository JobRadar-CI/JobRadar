import { describe, expect, it } from "vitest";
import { PROCESSING, TRANSFERS, isActive } from "@/lib/admin/compliance";

describe("compliance register (M10)", () => {
  it("lists every processing with its legal basis and retention", () => {
    expect(PROCESSING.length).toBeGreaterThanOrEqual(6);
    for (const p of PROCESSING) {
      expect(p.basis).not.toBe("");
      expect(p.retention).not.toBe("");
    }
  });

  it("names every provider cited in CLAUDE.md §15", () => {
    const names = TRANSFERS.map((t) => t.provider).join(" ");
    for (const provider of ["Vercel", "Supabase", "Anthropic", "Techmap"])
      expect(names).toContain(provider);
  });

  it("reads only whether a key is present, never its value", () => {
    const anthropic = TRANSFERS.find((t) => t.provider === "Anthropic")!;
    expect(isActive(anthropic, {})).toBe(false);
    expect(isActive(anthropic, { ANTHROPIC_API_KEY: "  " })).toBe(false);
    expect(isActive(anthropic, { ANTHROPIC_API_KEY: "x" })).toBe(true);
    const vercel = TRANSFERS.find((t) => t.provider === "Vercel")!;
    expect(isActive(vercel, {})).toBe(true);
  });
});
