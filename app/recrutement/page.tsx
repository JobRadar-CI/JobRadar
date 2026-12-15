import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, ChevronRight, Circle } from "lucide-react";
import { CompanyStatusBanner } from "@/components/features/recruiters/CompanyStatusBanner";
import { Card } from "@/components/ui/Card";
import { requireRecruiter } from "@/lib/recruiters/queries";

export const metadata: Metadata = { title: "Tableau de bord" };

/** M4 · Recruiter dashboard: company status and first steps. Offers arrive with M5. */
export default async function RecruiterDashboard({
  searchParams,
}: {
  searchParams: Promise<{ bienvenue?: string }>;
}) {
  const [{ bienvenue }, space] = await Promise.all([
    searchParams,
    requireRecruiter(),
  ]);
  const { company } = space;
  const firstName = space.fullName?.split(" ")[0];
  const { count: members } = await space.db
    .from("company_members")
    .select("id", { count: "exact", head: true })
    .eq("company_id", company.id);

  const steps = [
    { done: true, label: "Créer ton espace recruteur", href: null },
    {
      done: !!company.logoUrl,
      label: "Ajouter le logo de l’entreprise",
      href: "/recrutement/entreprise#logo",
    },
    {
      done: !!company.description,
      label: "Présenter l’entreprise aux candidats",
      href: "/recrutement/entreprise",
    },
    {
      done: (members ?? 1) > 1,
      label: "Inviter un collègue (facultatif)",
      href: "/recrutement/entreprise#equipe",
    },
    {
      done: company.status === "verified",
      label: "Vérification par l’équipe JobRadar",
      href: null,
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {bienvenue ? (
        <p
          role="status"
          className="rounded-field bg-mint-100 px-4 py-3 font-semibold text-mint-700"
        >
          Ton espace recruteur est créé. Bienvenue !
        </p>
      ) : null}
      <header>
        <p className="text-xs font-bold tracking-[0.2em] text-mint-700 uppercase">
          {company.name}
        </p>
        <h1 className="mt-1 font-display text-[26px] leading-tight font-extrabold text-navy lg:text-3xl">
          Bonjour{firstName ? ` ${firstName}` : ""} 👋
        </h1>
      </header>
      <CompanyStatusBanner company={company} />

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <section aria-labelledby="steps-title" className="flex flex-col gap-3">
          <h2
            id="steps-title"
            className="font-display text-lg font-bold text-navy"
          >
            Pour bien démarrer
          </h2>
          <Card className="p-0">
            <ul className="divide-y divide-line">
              {steps.map((s) => {
                const Icon = s.done ? CheckCircle2 : Circle;
                const body = (
                  <>
                    <Icon
                      aria-hidden="true"
                      className={
                        s.done
                          ? "size-6 shrink-0 text-mint-600"
                          : "size-6 shrink-0 text-line"
                      }
                    />
                    <span
                      className={
                        s.done
                          ? "flex-1 text-muted line-through"
                          : "flex-1 font-semibold text-navy"
                      }
                    >
                      {s.label}
                    </span>
                    {s.href && !s.done ? (
                      <ChevronRight
                        aria-hidden="true"
                        className="size-5 text-muted"
                      />
                    ) : null}
                  </>
                );
                return (
                  <li key={s.label}>
                    {s.href && !s.done ? (
                      <Link
                        href={s.href}
                        className="flex min-h-14 items-center gap-3 px-4 hover:bg-bg"
                      >
                        {body}
                      </Link>
                    ) : (
                      <div className="flex min-h-14 items-center gap-3 px-4">
                        {body}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        </section>
        <section aria-labelledby="next-title" className="flex flex-col gap-3">
          <h2
            id="next-title"
            className="font-display text-lg font-bold text-navy"
          >
            Tes offres
          </h2>
          <Card tone="dark" className="flex flex-col gap-2 p-5">
            <p className="font-display text-3xl font-extrabold text-mint">0</p>
            <p className="text-white/80">
              offre publiée. La création d’offres arrive très bientôt dans ton
              espace
              {company.status === "verified"
                ? "."
                : " ; d’ici là, finis de présenter ton entreprise."}
            </p>
          </Card>
        </section>
      </div>
    </div>
  );
}
