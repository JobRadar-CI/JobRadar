import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { OfferView } from "@/components/features/jobs/OfferView";
import { getOffer } from "@/lib/matching/queries";
import { getUserId } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Détail de l’offre" };

export default async function OfferPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erreur?: string; limite?: string; ajoutee?: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const job = await getOffer(id);
  if (job === null) {
    if (!(await getUserId())) redirect(`/connexion?next=/offres/${id}`);
    notFound();
  }
  const { erreur, limite, ajoutee } = await searchParams;
  return (
    <OfferView
      job={job}
      variant="page"
      error={erreur}
      ajoutee={ajoutee}
      limite={limite}
    />
  );
}
