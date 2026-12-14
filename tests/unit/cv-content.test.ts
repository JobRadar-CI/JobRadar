import { describe, expect, test } from "vitest";
import {
  addTags,
  bulletsFromText,
  canUndo,
  clean,
  HISTORY_LIMIT,
  monthValue,
  move,
  periodError,
  push,
  removeAt,
  replace,
  startHistory,
  undo,
  validProfile,
} from "@/lib/cv/content";
import { cropBox } from "@/lib/cv/crop";
import { emptyCvProfile } from "@/lib/cv/schema";

describe("lists", () => {
  test("move, remove", () => {
    expect(move(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
    expect(move(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"]);
    expect(move(["a", "b"], 0, 5)).toEqual(["a", "b"]);
    expect(removeAt(["a", "b", "c"], 1)).toEqual(["a", "c"]);
  });

  test("tags: split, trim, no duplicates, capped", () => {
    expect(addTags(["Excel"], " excel , Word;SAP ", 10)).toEqual([
      "Excel",
      "Word",
      "SAP",
    ]);
    expect(addTags(["a"], "b, c, d", 2)).toEqual(["a", "b"]);
  });

  test("bullets: one per line, dashes dropped", () => {
    expect(
      bulletsFromText("- Gestion des stocks\n\n• Inventaires  mensuels\n"),
    ).toEqual(["Gestion des stocks", "Inventaires mensuels"]);
  });

  test("text and dates", () => {
    expect(clean("  Aya   Koné ")).toBe("Aya Koné");
    expect(clean("   ")).toBeNull();
    expect(monthValue("2021-03")).toBe("2021-03");
    expect(monthValue("")).toBeNull();
    expect(periodError("2022-05", "2021-01")).toMatch(/avant/);
    expect(periodError("2021-01", "2022-05")).toBeNull();
  });

  test("a profile too long for the schema is refused", () => {
    const p = emptyCvProfile();
    expect(validProfile(p)).not.toBeNull();
    expect(validProfile({ ...p, summary: "x".repeat(2000) })).toBeNull();
  });
});

describe("undo", () => {
  test("each change is a step; typing in one sheet is merged", () => {
    let h = startHistory(1);
    expect(canUndo(h)).toBe(false);
    h = push(h, 2);
    h = push(h, 3);
    h = replace(h, 4); // same sheet: merged with the step that made 3
    expect(h.present).toBe(4);
    h = undo(h);
    expect(h.present).toBe(2);
    h = undo(h);
    expect(h.present).toBe(1);
    expect(undo(h)).toBe(h);
  });

  test("history is capped", () => {
    let h = startHistory(0);
    for (let i = 1; i <= HISTORY_LIMIT + 10; i++) h = push(h, i);
    expect(h.past).toHaveLength(HISTORY_LIMIT);
  });
});

describe("photo crop", () => {
  test("centred square on the short side at zoom 1", () => {
    const box = cropBox(1200, 800, 1, { x: 0, y: 0 }, 260);
    expect(box).toMatchObject({ sx: 200, sy: 0, size: 800 });
  });

  test("zoom shrinks the square; dragging is clamped to the picture", () => {
    const zoomed = cropBox(1000, 1000, 2, { x: 0, y: 0 }, 250);
    expect(zoomed.size).toBe(500);
    expect(zoomed.sx).toBe(250);
    const far = cropBox(1000, 1000, 2, { x: 9999, y: -9999 }, 250);
    expect(far.sx).toBe(0);
    expect(far.sy).toBe(500);
  });
});
