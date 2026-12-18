import { publicDb } from "@/lib/public-db";

export type PublicTestimonial = {
  id: string;
  fullName: string;
  city: string | null;
  roleLabel: string | null;
  quote: string;
};

/**
 * Real testimonials published in the back-office, with the person's consent (M10).
 * Empty when there is none or the database cannot be read.
 */
export async function getPublishedTestimonials(): Promise<PublicTestimonial[]> {
  const db = publicDb();
  if (!db) return [];
  try {
    const { data, error } = await db
      .from("testimonials")
      .select("id, full_name, city, role_label, quote")
      .eq("published", true)
      .order("position")
      .limit(6);
    if (error || !data) return [];
    return data.map((t) => ({
      id: t.id,
      fullName: t.full_name,
      city: t.city,
      roleLabel: t.role_label,
      quote: t.quote,
    }));
  } catch {
    return [];
  }
}
