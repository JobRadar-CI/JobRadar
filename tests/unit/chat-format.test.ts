import { describe, expect, it } from "vitest";
import { chatSegments } from "@/lib/agent/format";

describe("chatSegments", () => {
  it("turns the marks into styles", () => {
    expect(chatSegments("Envoie **le métier**, ex : *vendeur*.")).toEqual([
      { text: "Envoie " },
      { text: "le métier", style: "bold" },
      { text: ", ex : " },
      { text: "vendeur", style: "italic" },
      { text: "." },
    ]);
  });

  it("leaves other asterisks as typed", () => {
    for (const text of ["2 * 3 * 4", "Note *", "**pas fermé", "a*b*c"]) {
      expect(chatSegments(text)).toEqual([{ text }]);
    }
  });
});
