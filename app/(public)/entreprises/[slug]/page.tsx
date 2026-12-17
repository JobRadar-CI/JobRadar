import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck, Globe, MapPin, Users } from "lucide-react";
import { CompanyLogo } from "@/components/features/recruiters/CompanyLogo";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ButtonLink } from "@/components/ui/Button";
import Link from "next/link";
import { listPublicCompanyJobs } from "@/lib/recruiters/jobs";
import { getPublicCompany } from "@/lib/recruiters/queries";
import { createClient } from "@/lib/supabase/server";
import { COMPANY_SIZES } from "@/lib/recruiters/schema";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const company = await getPublicCompany(slug);
  return company
    ? {
        title: `${company.name} recrute`,
        description:
          company.description?.slice(0, 160) ??
          `${company.name}, entreprise vérifiée sur JobRadar.`,
      }
    : { title: "Entreprise introuvable" };
}

/** M4/M5 · Public page of a verified company and its open offers. */
export default async function CompanyPublicPage({ params }: Props) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) notFound();
  const company = await getPublicCompany(slug);
  if (!company) notFound();
  const db = await createClient();
  const jobs = db ? await listPublicCompanyJobs(db, company.id) : [];
  const size = COMPANY_SIZES.find((s) => s.value === company.size)?.label;
  let host: string | null = null;
  try {
    host = company.website ? new URL(company.website).host : null;
  } catch {
    host = null;
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 pt-8 pb-16">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <CompanyLogo name={company.name} url={company.logoUrl} size={88} />
        <div className="min-w-0">
          <h1 className="font-display text-[28px] leading-tight font-extrabold text-navy sm:text-4xl">
            {company.name}
          </h1>
          <p className="mt-2 inline-flex min-h-7 items-center gap-1 rounded-full bg-mint-100 px-3 text-sm font-semibold text-mint-700">
            <BadgeCheck aria-hidden="true" className="size-4" /> Entreprise
            vérifiée
          </p>
        </div>
      </header>

      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-navy">
        {company.sector ? (
          <li className="font-semibold">{company.sector}</li>
        ) : null}
        {company.city ? (
          <li className="flex items-center gap-1.5">
            <MapPin aria-hidden="true" className="size-4 text-muted" />{" "}
            {company.city}
          </li>
        ) : null}
        {size ? (
          <li className="flex items-center gap-1.5">
            <Users aria-hidden="true" className="size-4 text-muted" /> {size}
          </li>
        ) : null}
        {company.website && host ? (
          <li className="flex items-center gap-1.5">
            <Globe aria-hidden="true" className="size-4 text-muted" />
            <a
              href={company.website}
              rel="noopener noreferrer nofollow"
              target="_blank"
              className="text-blue underline underline-offset-4"
            >
              {host}
            </a>
          </li>
        ) : null}
      </ul>

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr] lg:items-start">
        <div className="flex flex-col gap-5">
          {company.description ? (
            <Card className="p-5">
              <h2 className="font-display text-lg font-bold text-navy">
                Présentation
              </h2>
              <p className="mt-2 whitespace-pre-line text-navy/90">
                {company.description}
              </p>
            </Card>
          ) : null}
          {company.benefits ? (
            <Card tone="tip" className="p-5">
              <h2 className="font-display text-lg font-bold text-navy">
                Avantages
              </h2>
              <p className="mt-2 whitespace-pre-line text-navy/90">
                {company.benefits}
              </p>
            </Card>
          ) : null}
        </div>
        <section aria-labelledby="offers-title" className="flex flex-col gap-3">
          <h2
            id="offers-title"
            className="font-display text-lg font-bold text-navy"
          >
            Offres ouvertes
          </h2>
          {jobs.length ? (
            <ul className="flex flex-col gap-3">
              {jobs.map((job) => (
                <li key={job.id}>
                  <Link href={`/emplois/${job.id}`} className="block">
                    <Card className="flex flex-col gap-1 p-4 transition-shadow hover:shadow-md">
                      <p className="font-bold text-navy">{job.title}</p>
                      <p className="text-sm text-muted">
                        {[job.contractType, job.city]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </Card>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="Pas encore d’offre ouverte"
              action={
                <ButtonLink
                  href="/inscription"
                  variant="secondary"
                  size="compact"
                >
                  Recevoir les offres
                </ButtonLink>
              }
            >
              Crée ton compte JobRadar : Radar te prévient dès qu’une offre te
              correspond.
            </EmptyState>
          )}
        </section>
      </div>
    </div>
  );
}
