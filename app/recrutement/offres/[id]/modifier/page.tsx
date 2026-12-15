import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { JobWizard } from "@/components/features/recruiters/JobWizard";
import { getCompanyJob } from "@/lib/recruiters/jobs";
import { jobToValues } from "@/lib/recruiters/job-values";
import { requireRecruiter } from "@/lib/recruiters/queries";

export const metadata: Metadata = { title: "Modifier l’offre" };

export default async function EditJobPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string }>;
}) {
  const [{ id }, { ok }] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();
  const space = await requireRecruiter();
  const job = await getCompanyJob(space, id);
  if (!job) notFound();
  if (job.status === "closed") redirect(`/recrutement/offres/${id}`);
  return (
    <div className="-mx-4 -mt-5 flex flex-col gap-4 lg:-mx-8 lg:-mt-8">
      <ScreenHeader
        title="Modifier l’offre"
        backHref={`/recrutement/offres/${id}`}
      />
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 lg:px-0">
        {ok === "copie" ? (
          <p
            role="status"
            className="rounded-field bg-mint-100 px-4 py-3 font-semibold text-mint-700"
          >
            Copie créée en brouillon. Ajuste-la puis publie-la.
          </p>
        ) : null}
        <JobWizard
          jobId={job.id}
          initial={jobToValues(job)}
          companyName={space.company.name}
          published={job.status === "published"}
        />
      </div>
    </div>
  );
}
