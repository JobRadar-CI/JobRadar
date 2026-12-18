import { describe, expect, it } from "vitest";
import { APPLICATION_COLUMNS, columnOf } from "@/lib/applications/display";
import { APPLICATION_STATUSES } from "@/lib/applications/schema";

describe("application columns on computers (M12)", () => {
  it("puts every status in exactly one column", () => {
    for (const status of APPLICATION_STATUSES) {
      const owners = APPLICATION_COLUMNS.filter((c) =>
        (c.statuses as readonly string[]).includes(status),
      );
      expect(owners, status).toHaveLength(1);
      expect(columnOf(status).key).toBe(owners[0]!.key);
    }
  });

  it("follows the order an application moves", () => {
    expect(APPLICATION_COLUMNS.map((c) => c.label)).toEqual([
      "À envoyer",
      "Envoyées",
      "Entretien",
      "Réponse",
    ]);
  });
});
