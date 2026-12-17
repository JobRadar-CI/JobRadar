/**
 * `pnpm jobs:probe --source <name> [--days 7]` (sources: lib/jobs/sources)
 * Measures how many Ivorian offers a source provides, per day and per city, without
 * writing anything (CLAUDE.md §10, first deliverable of Lot 5).
 */
import { formatProbe, probeSource } from "@/lib/jobs/probe";
import { sourceByName } from "@/lib/jobs/sources";

function arg(name: string, fallback: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1]! : fallback;
}

async function main() {
  const name = arg("source", "techmap");
  const days = Math.min(30, Math.max(1, Number(arg("days", "7")) || 7));
  const source = sourceByName(name);
  if (!source) {
    console.error(`Source inconnue ou non configurée : ${name}.`);
    process.exit(1);
  }
  console.log(formatProbe(await probeSource(source, days)));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
