import { createClient } from "@/lib/supabase/server";

export type PublicOffer = {
  id: string;
  title: string;
  city: string | null;
  contractType: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string | null;
  description: string | null;
  skills: string[];
  publishedAt: string | null;
  expiresAt: string | null;
  company: { name: string; slug: string } | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * A published offer of a verified company, readable without an account (M11: public
 * offer pages, indexable). Other offers stay behind sign-in. Null when unknown or closed.
 */
export async function getPublicOffer(id: string): Promise<PublicOffer | null> {
  if (!UUID.test(id)) return null;
  const db = await createClient();
  if (!db) return null;
  const { data } = await db
    .from("jobs")
    .select(
      "id, title, city, contract_type, salary_min, salary_max, currency, description, skills, published_at, expires_at, company_id, companies(name, slug, status)",
    )
    .eq("id", id)
    .eq("status", "published")
    .not("company_id", "is", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (!data) return null;
  const company = data.companies as unknown as {
    name: string;
    slug: string;
    status: string;
  } | null;
  if (!company || company.status !== "verified") return null;
  return {
    id: data.id,
    title: data.title,
    city: data.city,
    contractType: data.contract_type,
    salaryMin: data.salary_min,
    salaryMax: data.salary_max,
    currency: data.currency,
    description: data.description,
    skills: data.skills ?? [],
    publishedAt: data.published_at,
    expiresAt: data.expires_at,
    company: { name: company.name, slug: company.slug },
  };
}
