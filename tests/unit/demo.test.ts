import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";

test("l’export autonome exécute les parcours de régression", () => {
  const dir = mkdtempSync(join(tmpdir(), "jobradar-"));
  const preview = join(dir, "demo.html");
  try {
    execFileSync(process.execPath, ["scripts/export-preview.mjs", preview]);
    const result = execFileSync(
      process.execPath,
      ["scripts/test-preview.mjs", preview],
      { encoding: "utf8" },
    );
    expect(result).toContain("CV persistant");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
