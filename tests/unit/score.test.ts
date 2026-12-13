import { describe, expect, test } from "vitest";
import { clampScore, easeOutCubic } from "@/lib/ui/score";

describe("clampScore", () => {
  test.each([
    [94, 94],
    [86.4, 86],
    [-5, 0],
    [140, 100],
    [Number.NaN, 0],
  ])("%s → %s", (input, expected) => {
    expect(clampScore(input)).toBe(expected);
  });
});

describe("easeOutCubic", () => {
  test("starts at 0, ends at 1 and stays within bounds", () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(2)).toBe(1);
    expect(easeOutCubic(-1)).toBe(0);
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5);
  });
});
