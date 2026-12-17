import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, Briefcase, Calendar, MapPin, Wallet } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { getPublicOffer, type PublicOffer } from "@/lib/jobs/public";

type Props = { params: Promise<{ id: string }> };

const dateFr = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date(iso))
    : null;

function salary(o: PublicOffer) {
  if (!o.salaryMin && !o.salaryMax) return null;
  const fmt = (n: number) =>
    new Intl.NumberFormat("fr-FR").format(n).replace(/ | /g, " ");
  const cur = o.currency === "XOF" || !o.currency ? "FCFA" : o.currency;
  if (o.salaryMin && o.salaryMax && o.salaryMin !== o.salaryMax)
    return `${fmt(o.salaryMin)} à ${fmt(o.salaryMax)} ${cur}`;
  return `${fmt((o.salaryMin ?? o.salaryMax)!)} ${cur}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const offer = await getPublicOffer(id);
  if (!offer) return { title: "Offre introuvable", robots: { index: false } };
  const where = [offer.company?.name, offer.city].filter(Boolean).join(", ");
  return {
    title: `${offer.title}${where ? ` · ${where}` : ""}`,
    description: (
      offer.description ??
      `${offer.title} chez ${offer.company?.name ?? "une entreprise vérifiée"}.`
    ).slice(0, 160),
    alternates: { canonical: `/emplois/${offer.id}` },
  };
}

/** M11 · Public, indexable page of a verified company's offer, with a sign-up call. */
export default async function PublicOfferPage({ params }: Props) {
  const { id } = await params;
  const offer = await getPublicOffer(id);
  if (!offer) notFound();
  const pay = salary(offer);
  const next = `/offres/${offer.id}`;
  return (
    <div className="mx-auto grid max-w-5xl gap-6 px-4 pt-8 pb-16 lg:grid-cols-[1.6fr_1fr] lg:items-start">
      <article className="flex flex-col gap-5">
        <header className="flex flex-col gap-2">
          <h1 className="font-display text-[28px] leading-tight font-extrabold text-balance text-navy sm:text-4xl">
            {offer.title}
          </h1>
          {offer.company ? (
            <p className="flex flex-wrap items-center gap-2 text-base text-navy">
              <Link
                href={`/entreprises/${offer.company.slug}`}
                className="font-semibold text-blue underline underline-offset-4"
              >
                {offer.company.name}
              </Link>
              <span className="inline-flex min-h-7 items-center gap-1 rounded-full bg-mint-100 px-3 text-sm font-semibold text-mint-700">
                <BadgeCheck aria-hidden="true" className="size-4" /> Entreprise
                vérifiée
              </span>
            </p>
          ) : null}
        </header>
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-base text-navy">
          {offer.city ? (
            <li className="flex items-center gap-1.5">
              <MapPin aria-hidden="true" className="size-4 text-muted" />{" "}
              {offer.city}
            </li>
          ) : null}
          {offer.contractType ? (
            <li className="flex items-center gap-1.5">
              <Briefcase aria-hidden="true" className="size-4 text-muted" />{" "}
              {offer.contractType}
            </li>
          ) : null}
          {pay ? (
            <li className="flex items-center gap-1.5">
              <Wallet aria-hidden="true" className="size-4 text-muted" /> {pay}
            </li>
          ) : null}
          {offer.publishedAt ? (
            <li className="flex items-center gap-1.5">
              <Calendar aria-hidden="true" className="size-4 text-muted" />{" "}
              Publiée le {dateFr(offer.publishedAt)}
            </li>
          ) : null}
        </ul>
        {offer.description ? (
          <section
            aria-labelledby="desc-title"
            className="rounded-card border border-line bg-white p-5"
          >
            <h2
              id="desc-title"
              className="font-display text-lg font-bold text-navy"
            >
              Le poste
            </h2>
            <p className="mt-2 text-base whitespace-pre-line text-navy/90">
              {offer.description}
            </p>
          </section>
        ) : null}
        {offer.skills.length ? (
          <section aria-labelledby="skills-title">
            <h2
              id="skills-title"
              className="font-display text-lg font-bold text-navy"
            >
              Compétences
            </h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {offer.skills.map((s) => (
                <li
                  key={s}
                  className="inline-flex min-h-8 items-center rounded-full bg-blue-50 px-3 text-sm font-semibold text-blue"
                >
                  {s}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </article>
      <aside className="flex flex-col gap-3 rounded-card bg-navy p-5 text-white lg:sticky lg:top-20">
        <p className="font-display text-xl font-bold">Postule avec Radar</p>
        <p className="text-base text-white/80">
          Crée ton compte gratuit : Radar calcule ton score pour cette offre,
          adapte ton CV et prépare ta lettre.
        </p>
        <Link
          href={`/inscription?next=${encodeURIComponent(next)}`}
          className={buttonClasses("accent", "md", "w-full")}
        >
          Postuler gratuitement
        </Link>
        <Link
          href={`/connexion?next=${encodeURIComponent(next)}`}
          className="inline-flex min-h-11 items-center justify-center text-base font-semibold text-mint underline"
        >
          J’ai déjà un compte
        </Link>
        {offer.expiresAt ? (
          <p className="text-sm text-white/70">
            Offre ouverte jusqu’au {dateFr(offer.expiresAt)}.
          </p>
        ) : null}
      </aside>
    </div>
  );
}
