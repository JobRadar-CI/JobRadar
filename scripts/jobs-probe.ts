/**
 * `pnpm jobs:probe [--source techmap] [--days 7] [--details] [--pages 3]`
 * Measures how many Ivorian offers a source provides, without writing anything
 * (CLAUDE.md §10). A source that gives a total is asked once (1 request). `--details`
 * reads the offers to count them per day and per city (1 request per page of 10).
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
  const details = process.argv.includes("--details");
  if (source.total && !details) {
    const now = new Date();
    const since = new Date(now.getTime() - days * 86_400_000);
    const total = await source.total({ country: "CI", since, until: now });
    console.log(
      `Source : ${source.name} · ${days} derniers jours\nOffres trouvées en Côte d’Ivoire : ${total} (1 requête)`,
    );
    const left = source.remainingRequests?.();
    if (left !== null && left !== undefined)
      console.log(`Requêtes gratuites restantes ce mois-ci : ${left}`);
    return;
  }
  const pages = Math.min(
    20,
    Math.max(1, Number(arg("pages", String(source.maxPages))) || 1),
  );
  const report = await probeSource({ ...source, maxPages: pages }, days);
  console.log(formatProbe(report));
  if (source.pageSize && report.fetched === pages * source.pageSize)
    console.log(`\nRésultat partiel : limité à ${pages} requêtes (--pages).`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
