import type { JobSourceAdapter } from "../types";
import { demoSource } from "./demo";

/**
 * Sources collected by the pipeline, from JOBRADAR_CATALOG_SOURCE (comma list).
 * Default: the fictional demo source everywhere except production, where fictional
 * offers must never appear; production collects nothing until a real source is set.
 *
 * Techmap is not wired yet: its adapter will be written from the official
 * documentation once the access (RapidAPI key and plan) is approved (docs/PROGRESS.md).
 */
const ADAPTERS: Record<string, JobSourceAdapter> = {
  demo: demoSource as JobSourceAdapter,
};

export function configuredSources(
  env: Record<string, string | undefined> = process.env,
): { sources: JobSourceAdapter[]; unknown: string[] } {
  const production = env.VERCEL_ENV === "production";
  const names = (env.JOBRADAR_CATALOG_SOURCE ?? (production ? "" : "demo"))
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const sources: JobSourceAdapter[] = [];
  const unknown: string[] = [];
  for (const name of new Set(names)) {
    const adapter = ADAPTERS[name];
    // Fictional offers never reach the production catalogue, even if configured.
    if (!adapter || (production && name === "demo")) unknown.push(name);
    else sources.push(adapter);
  }
  return { sources, unknown };
}

export function sourceByName(name: string): JobSourceAdapter | null {
  return ADAPTERS[name] ?? null;
}
