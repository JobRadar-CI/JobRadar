import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { QuestionCard } from "@/components/features/interview/QuestionCard";
import { userSession } from "@/lib/applications/queries";
import {
  COMMON_QUESTIONS,
  GENERAL_SLUG,
  guessSector,
  SECTORS,
  sectorBySlug,
} from "@/lib/interview/questions";
import { checkQuota } from "@/lib/payments/billing";
import { cn } from "@/lib/ui/cn";

export const metadata: Metadata = { title: "Préparer un entretien" };

export default async function InterviewPage({
  searchParams,
}: {
  searchParams: Promise<{ secteur?: string }>;
}) {
  const s = await userSession();
  if (!s) redirect("/connexion?next=/candidatures/entretien");
  const { secteur } = await searchParams;

  // Default sector: the job of an interview in progress, else the profile's target.
  let slug = secteur;
  if (!slug) {
    const [{ data: apps }, { data: profile }] = await Promise.all([
      s.db
        .from("applications")
        .select("job:jobs(title, category)")
        .eq("user_id", s.userId)
        .eq("status", "interview")
        .order("updated_at", { ascending: false })
        .limit(1),
      s.db
        .from("profiles")
        .select("target_role")
        .eq("user_id", s.userId)
        .maybeSingle(),
    ]);
    const job = apps?.[0]?.job;
    slug =
      guessSector(job ? `${job.category ?? ""} ${job.title}` : null) ??
      guessSector(profile?.target_role) ??
      GENERAL_SLUG;
  }
  const sector = sectorBySlug(slug);
  const quota = await checkQuota(s.db, "interview_feedback", true);
  const left =
    quota.limit === null ? null : Math.max(0, quota.limit - quota.used);

  // The chosen sector comes first, so it is visible without scrolling the chips.
  const chips = [
    ...(sector ? [{ slug: sector.slug, label: sector.label }] : []),
    { slug: GENERAL_SLUG, label: "Questions générales" },
    ...SECTORS.filter((x) => x.slug !== sector?.slug).map((x) => ({
      slug: x.slug,
      label: x.label,
    })),
  ];

  return (
    <>
      <ScreenHeader title="Préparer un entretien" backHref="/candidatures" />
      <div className="flex flex-col gap-4 px-4 pt-4 pb-8">
        <p className="text-navy">
          Les questions qu’on te posera sûrement, avec ce que le recruteur veut
          savoir. Entraîne-toi à l’écrit : Radar relit ta réponse.
        </p>
        <nav
          aria-label="Choisir un métier"
          className="-mx-4 overflow-x-auto px-4"
        >
          <ul className="flex gap-2 pb-1 whitespace-nowrap">
            {chips.map((c) => {
              const active = c.slug === (sector?.slug ?? GENERAL_SLUG);
              return (
                <li key={c.slug}>
                  <Link
                    href={`/candidatures/entretien?secteur=${c.slug}`}
                    replace
                    scroll={false}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "inline-flex min-h-11 items-center rounded-full border px-4 text-[15px] font-semibold",
                      active
                        ? "border-navy bg-navy text-white"
                        : "border-line bg-white text-navy",
                    )}
                  >
                    {c.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <p className="text-sm text-muted">
          {left === null
            ? "Avis de Radar : inclus dans ton pass."
            : `Avis de Radar : ${left} sur ${quota.limit} restants ce mois. Les questions et conseils restent libres.`}
        </p>

        {sector ? (
          <section aria-labelledby="q-secteur" className="flex flex-col gap-3">
            <h2
              id="q-secteur"
              className="font-display text-xl font-bold text-navy"
            >
              {sector.label}
            </h2>
            <ul className="flex flex-col gap-3">
              {sector.questions.map((question) => (
                <QuestionCard key={question.id} question={question} />
              ))}
            </ul>
          </section>
        ) : null}
        <section aria-labelledby="q-communes" className="flex flex-col gap-3">
          <h2
            id="q-communes"
            className="font-display text-xl font-bold text-navy"
          >
            Les questions qu’on pose partout
          </h2>
          <ul className="flex flex-col gap-3">
            {COMMON_QUESTIONS.map((question) => (
              <QuestionCard key={question.id} question={question} />
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
