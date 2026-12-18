import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { updateApplicationStatus } from "@/lib/applications/prepare";
import { getApplication, listApplications } from "@/lib/applications/queries";
import { applicationStatusSchema } from "@/lib/applications/schema";
import { getImprovedCv } from "@/lib/cv/improved";
import { getOffers } from "@/lib/matching/queries";
import { mobilityLabel } from "@/lib/profile/options";
import type { Database } from "@/lib/supabase/database.types";

type Db = SupabaseClient<Database>;
export type ToolContext = { db: Db; userId: string };

/**
 * Radar's tools (CLAUDE.md §9). Each one validates its input with zod, reads or writes
 * only the user's own data (user session + RLS), returns a short result and logs one
 * line without personal data. Rule-based code calls them directly; the Anthropic model
 * will call the same functions through tool use.
 */

function log(tool: string, detail: string) {
  console.info(`[agent] tool=${tool} ${detail}`);
}

export const getProfileInput = z.object({});
export async function getProfile(ctx: ToolContext) {
  const [{ data: account }, cv] = await Promise.all([
    ctx.db
      .from("profiles")
      .select(
        "full_name, city, target_role, target_roles, contract_types, mobility, salary_expectation_fcfa",
      )
      .eq("user_id", ctx.userId)
      .maybeSingle(),
    getImprovedCv(),
  ]);
  log("get_profile", `cv=${cv ? "yes" : "no"}`);
  return {
    firstName:
      (account?.full_name ?? cv?.profile.identity.fullName)?.split(/\s+/)[0] ??
      null,
    city: account?.city ?? cv?.profile.identity.city ?? null,
    targetRole: account?.target_role ?? cv?.profile.headline ?? null,
    otherTargetRoles: account?.target_roles?.slice(1) ?? [],
    contracts: account?.contract_types ?? [],
    mobility: mobilityLabel(account?.mobility ?? null),
    salaryExpectation: account?.salary_expectation_fcfa ?? null,
    cvScore: cv?.scoreAfter ?? null,
    hasCv: cv !== null,
  };
}

export const searchJobsInput = z.object({
  query: z.string().max(100).optional(),
  city: z.string().max(60).optional(),
  contract: z.string().max(20).optional(),
  limit: z.number().int().min(1).max(10).default(3),
});
export async function searchJobs(input: z.input<typeof searchJobsInput>) {
  const p = searchJobsInput.parse(input);
  const result = await getOffers({
    q: p.query,
    ville: p.city,
    contrat: p.contract,
  });
  const jobs = (result?.jobs ?? [])
    .filter((j) => !j.isSuspicious)
    .slice(0, p.limit);
  log("search_jobs", `found=${result?.total ?? 0}`);
  return { total: result?.total ?? 0, jobs };
}

export const applicationInput = z.object({ application_id: z.uuid() });
export async function getApplicationTool(
  ctx: ToolContext,
  input: z.input<typeof applicationInput>,
) {
  const p = applicationInput.parse(input);
  const app = await getApplication(p.application_id, { db: ctx.db });
  log("get_application", `found=${app ? "yes" : "no"}`);
  return app;
}

export async function latestApplications(ctx: ToolContext) {
  return (await listApplications({ db: ctx.db })) ?? [];
}

export const trackApplicationInput = z.object({
  application_id: z.uuid(),
  status: applicationStatusSchema,
});
/** Only called after the user said it themselves ("j’ai relancé"). */
export async function trackApplication(
  ctx: ToolContext,
  input: z.input<typeof trackApplicationInput>,
) {
  const p = trackApplicationInput.parse(input);
  const ok = await updateApplicationStatus(ctx.db, p.application_id, p.status);
  log("track_application", `status=${p.status} ok=${ok}`);
  return { ok };
}
