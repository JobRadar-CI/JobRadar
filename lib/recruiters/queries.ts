import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { userSession } from "@/lib/applications/queries";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

type Db = SupabaseClient<Database>;

export const COMPANY_FIELDS =
  "id, name, slug, sector, size, city, website, rccm, description, benefits, logo_path, status, rejection_reason, verified_at, created_at, is_demo" as const;

export type Company = {
  /** Shared recruiter demo (fictional, reset every night). */
  isDemo: boolean;
  id: string;
  name: string;
  slug: string;
  sector: string | null;
  size: string | null;
  city: string | null;
  website: string | null;
  rccm: string | null;
  description: string | null;
  benefits: string | null;
  logoUrl: string | null;
  status: "pending" | "verified" | "rejected";
  rejectionReason: string | null;
  verifiedAt: string | null;
  createdAt: string;
};

type CompanyRow = {
  is_demo: boolean;
  id: string;
  name: string;
  slug: string;
  sector: string | null;
  size: string | null;
  city: string | null;
  website: string | null;
  rccm: string | null;
  description: string | null;
  benefits: string | null;
  logo_path: string | null;
  status: string;
  rejection_reason: string | null;
  verified_at: string | null;
  created_at: string;
};

export function logoUrl(db: Db, path: string | null): string | null {
  return path
    ? db.storage.from("logos").getPublicUrl(path).data.publicUrl
    : null;
}

export function toCompany(db: Db, r: CompanyRow): Company {
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    sector: r.sector,
    size: r.size,
    city: r.city,
    website: r.website,
    rccm: r.rccm,
    description: r.description,
    benefits: r.benefits,
    logoUrl: logoUrl(db, r.logo_path),
    status:
      r.status === "verified" || r.status === "rejected" ? r.status : "pending",
    rejectionReason: r.rejection_reason,
    verifiedAt: r.verified_at,
    createdAt: r.created_at,
    isDemo: r.is_demo,
  };
}

/** The signed-in account and its role (one read per request). */
export const getAccount = cache(async () => {
  const s = await userSession();
  if (!s) return null;
  const { data } = await s.db
    .from("profiles")
    .select("role, full_name, phone, is_demo, suspended_at")
    .eq("user_id", s.userId)
    .maybeSingle();
  return {
    ...s,
    role: data?.role ?? "candidate",
    fullName: data?.full_name ?? null,
    phone: data?.phone ?? null,
    isDemo: data?.is_demo ?? false,
    suspended: Boolean(data?.suspended_at),
  };
});

export type RecruiterSpace = NonNullable<
  Awaited<ReturnType<typeof getAccount>>
> & {
  company: Company;
  membership: { role: "owner" | "member"; jobTitle: string | null };
};

/** The recruiter's company and membership; null for any other account. */
export const getRecruiterSpace = cache(
  async (): Promise<RecruiterSpace | null> => {
    const account = await getAccount();
    if (!account || account.role !== "recruiter") return null;
    const { data } = await account.db
      .from("company_members")
      .select(`role, job_title, company:companies(${COMPANY_FIELDS})`)
      .eq("user_id", account.userId)
      .maybeSingle();
    if (!data?.company) return null;
    return {
      ...account,
      company: toCompany(account.db, data.company),
      membership: {
        role: data.role === "owner" ? "owner" : "member",
        jobTitle: data.job_title,
      },
    };
  },
);

/** Recruiter pages: anyone else gets a plain 404 (CLAUDE.md §8, M4). */
export async function requireRecruiter(): Promise<RecruiterSpace> {
  const space = await getRecruiterSpace();
  if (space?.suspended) redirect("/compte-suspendu");
  if (!space) notFound();
  return space;
}

export type TeamMember = {
  id: string;
  userId: string;
  name: string | null;
  role: "owner" | "member";
  jobTitle: string | null;
  isMe: boolean;
};
export type PendingInvitation = {
  id: string;
  email: string;
  expiresAt: string;
};

/** Members (names come from the members' profiles via a definer-free join is not
 * allowed by RLS, so only what the membership rows hold plus the viewer's name). */
export async function getTeam(space: RecruiterSpace): Promise<{
  members: TeamMember[];
  invitations: PendingInvitation[];
}> {
  const [{ data: members }, { data: invitations }] = await Promise.all([
    space.db
      .from("company_members")
      .select("id, user_id, role, job_title, created_at")
      .eq("company_id", space.company.id)
      .order("created_at"),
    space.db
      .from("company_invitations")
      .select("id, email, expires_at")
      .eq("company_id", space.company.id)
      .is("accepted_at", null)
      .gt("expires_at", new Date().toISOString())
      .order("created_at"),
  ]);
  return {
    members: (members ?? []).map((m) => ({
      id: m.id,
      userId: m.user_id,
      name: m.user_id === space.userId ? space.fullName : null,
      role: m.role === "owner" ? "owner" : "member",
      jobTitle: m.job_title,
      isMe: m.user_id === space.userId,
    })),
    invitations: (invitations ?? []).map((i) => ({
      id: i.id,
      email: i.email,
      expiresAt: i.expires_at,
    })),
  };
}

/** A verified company's public page (anyone, signed in or not). */
export async function getPublicCompany(slug: string): Promise<Company | null> {
  const db = await createClient();
  if (!db) return null;
  const { data } = await db
    .from("companies")
    .select(COMPANY_FIELDS)
    .eq("slug", slug)
    .eq("status", "verified")
    .maybeSingle();
  return data ? toCompany(db, data) : null;
}

/**
 * The verified company whose name is exactly the offer's company (case ignored).
 * Offers get a real company link (jobs.company_id) with M5; until then, the name.
 */
export async function findVerifiedCompany(
  name: string | null,
  companyId: string | null = null,
): Promise<{ slug: string; name: string } | null> {
  const db = await createClient();
  if (!db) return null;
  if (companyId) {
    const { data } = await db
      .from("companies")
      .select("slug, name")
      .eq("id", companyId)
      .eq("status", "verified")
      .maybeSingle();
    return data;
  }
  const clean = name?.trim();
  if (!clean || clean.length < 2) return null;
  const pattern = clean.replace(/[\\%_]/g, (c) => `\\${c}`);
  const { data } = await db
    .from("companies")
    .select("slug, name")
    .eq("status", "verified")
    .ilike("name", pattern)
    .limit(1)
    .maybeSingle();
  return data;
}

/** Counts a view of a published company offer (no-op for its own members). */
export async function recordJobView(jobId: string) {
  const db = await createClient();
  if (!db) return;
  const { error } = await db.rpc("record_job_view", { p_job_id: jobId });
  if (error)
    console.warn(`[jobs] view not recorded code=${error.code ?? "unknown"}`);
}
