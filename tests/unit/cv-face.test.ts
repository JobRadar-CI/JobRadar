import { describe, expect, it } from "vitest";
import { cropBox } from "@/lib/cv/crop";
import { frameFace } from "@/lib/cv/face";

const VIEW = 260;

const framed = (
  w: number,
  h: number,
  face: Parameters<typeof frameFace>[2],
) => {
  const { zoom, offset } = frameFace(w, h, face, VIEW);
  return { zoom, box: cropBox(w, h, zoom, offset, VIEW) };
};

describe("automatic photo framing", () => {
  it("centres the square on the face, slightly high", () => {
    const { box } = framed(1000, 1500, {
      x: 600,
      y: 300,
      width: 200,
      height: 200,
    });
    expect(box.size).toBeCloseTo(440);
    expect(box.sx + box.size / 2).toBeCloseTo(700);
    expect(box.sy + box.size * 0.45).toBeCloseTo(400);
  });

  it("never leaves the picture", () => {
    const { box } = framed(800, 800, { x: 0, y: 0, width: 120, height: 120 });
    expect(box.sx).toBe(0);
    expect(box.sy).toBe(0);
  });

  it("keeps the zoom within the slider", () => {
    expect(
      framed(2000, 2000, { x: 900, y: 900, width: 50, height: 50 }).zoom,
    ).toBe(3);
    expect(framed(500, 500, { x: 0, y: 0, width: 450, height: 450 }).zoom).toBe(
      1,
    );
  });
});
