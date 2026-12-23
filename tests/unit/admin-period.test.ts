import { expect, test } from "vitest";
import { resolvePeriod, trend } from "@/lib/admin/period";

const now = Date.parse("2026-12-23T12:00:00Z");

test("the dashboard period comes from the address", () => {
  expect(resolvePeriod({}, now)).toEqual({
    key: "30j",
    from: "2026-11-24",
    to: "2026-12-23",
  });
  expect(resolvePeriod({ periode: "hier" }, now).from).toBe("2026-12-22");
  expect(resolvePeriod({ periode: "7j" }, now).from).toBe("2026-12-17");
  expect(
    resolvePeriod(
      { periode: "perso", du: "2026-12-30", au: "2026-12-01" },
      now,
    ),
  ).toEqual({ key: "perso", from: "2026-12-01", to: "2026-12-23" });
  expect(
    resolvePeriod({ periode: "perso", du: "2020-01-01", au: "2026-12-01" }, now)
      .from,
  ).toBe("2025-12-01");
  expect(
    resolvePeriod({ periode: "perso", du: "2026-02-31", au: "x" }, now).key,
  ).toBe("30j");
});

test("the trend compares with the period before", () => {
  expect(trend(5, 4)).toBe(25);
  expect(trend(2, 4)).toBe(-50);
  expect(trend(3, 0)).toBeNull();
});
