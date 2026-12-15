import type { Metadata } from "next";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { JobWizard } from "@/components/features/recruiters/JobWizard";
import { emptyJobValues } from "@/lib/recruiters/job-values";
import { requireRecruiter } from "@/lib/recruiters/queries";

export const metadata: Metadata = { title: "Nouvelle offre" };

export default async function NewJobPage() {
  const space = await requireRecruiter();
  return (
    <div className="-mx-4 -mt-5 flex flex-col gap-4 lg:-mx-8 lg:-mt-8">
      <ScreenHeader title="Nouvelle offre" backHref="/recrutement/offres" />
      <div className="mx-auto w-full max-w-2xl px-4 lg:px-0">
        <JobWizard
          initial={emptyJobValues()}
          companyName={space.company.name}
        />
      </div>
    </div>
  );
}
