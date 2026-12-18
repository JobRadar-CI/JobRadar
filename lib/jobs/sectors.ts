/**
 * Sectors stored in `jobs.category` by the enrichment (lib/jobs/enrich.ts, same order).
 * Kept apart so the offer filters can use them in the browser without the rules.
 */
export const JOB_SECTORS = [
  "Logistique et transport",
  "Commerce et vente",
  "Comptabilité et finance",
  "Informatique et numérique",
  "Santé",
  "Enseignement et formation",
  "BTP et industrie",
  "Marketing et communication",
  "Hôtellerie et restauration",
  "Ressources humaines",
  "Administration et secrétariat",
  "Agriculture",
  "Autres métiers",
] as const;
export type JobSector = (typeof JOB_SECTORS)[number];
