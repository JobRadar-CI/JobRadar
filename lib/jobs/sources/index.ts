import type { JobSourceAdapter } from "../types";
import { techmapSource } from "./techmap";

/**
 * Sources collected by the pipeline, from JOBRADAR_CATALOG_SOURCE (comma list).
 * Nothing is collected until a real source is configured: no fictional offer is ever
 * collected, in any environment (demo mode abandoned on 17/12/2026).
 */
const ADAPTERS: Record<string, JobSourceAdapter> = {
  techmap: techmapSource,
};

export function configuredSources(
  env: Record<string, string | undefined> = process.env,
): { sources: JobSourceAdapter[]; unknown: string[] } {
  const names = (env.JOBRADAR_CATALOG_SOURCE ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const sources: JobSourceAdapter[] = [];
  const unknown: string[] = [];
  for (const name of new Set(names)) {
    const adapter = ADAPTERS[name];
    if (!adapter) unknown.push(name);
    else sources.push(adapter);
  }
  return { sources, unknown };
}

export function sourceByName(name: string): JobSourceAdapter | null {
  return ADAPTERS[name] ?? null;
}
