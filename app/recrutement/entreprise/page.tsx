import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { CompanyEditForm } from "@/components/features/recruiters/CompanyEditForm";
import { CompanyStatusBanner } from "@/components/features/recruiters/CompanyStatusBanner";
import { InviteForm } from "@/components/features/recruiters/InviteForm";
import { LogoForm } from "@/components/features/recruiters/LogoForm";
import { CompanyLogo } from "@/components/features/recruiters/CompanyLogo";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { cancelInvitation, removeMember } from "@/lib/recruiters/actions";
import { getTeam, requireRecruiter } from "@/lib/recruiters/queries";

export const metadata: Metadata = { title: "Entreprise" };

const OK: Record<string, string> = {
  invitation: "Invitation annulée.",
  membre: "Membre retiré de l’équipe.",
};

/** M4 · Company profile: presentation, logo, team and invitations. */
export default async function CompanyPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string }>;
}) {
  const [{ ok }, space] = await Promise.all([searchParams, requireRecruiter()]);
  const { company } = space;
  const owner = space.membership.role === "owner";
  const team = await getTeam(space);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-[26px] font-extrabold text-navy">
          Entreprise
        </h1>
        {company.status === "verified" ? (
          <Link
            href={`/entreprises/${company.slug}`}
            className="inline-flex min-h-11 items-center gap-2 font-semibold text-blue underline-offset-4 hover:underline"
          >
            Voir la page publique{" "}
            <ExternalLink aria-hidden="true" className="size-4" />
          </Link>
        ) : null}
      </header>
      {ok && OK[ok] ? (
        <p
          role="status"
          className="rounded-field bg-mint-100 px-4 py-3 font-semibold text-mint-700"
        >
          {OK[ok]}
        </p>
      ) : null}
      <CompanyStatusBanner company={company} />

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <section aria-labelledby="info-title" className="flex flex-col gap-4">
          <h2
            id="info-title"
            className="font-display text-lg font-bold text-navy"
          >
            Présentation
          </h2>
          <Card className="p-5">
            {owner ? (
              <CompanyEditForm company={company} />
            ) : (
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-3">
                  <CompanyLogo name={company.name} url={company.logoUrl} />
                  <p className="font-display text-xl font-bold text-navy">
                    {company.name}
                  </p>
                </div>
                <p className="text-muted">
                  {[company.sector, company.city].filter(Boolean).join(" · ")}
                </p>
                {company.description ? (
                  <p className="whitespace-pre-line text-navy">
                    {company.description}
                  </p>
                ) : null}
                <p className="text-sm text-muted">
                  Seul le responsable du compte peut modifier ces informations.
                </p>
              </div>
            )}
          </Card>
        </section>

        <div className="flex flex-col gap-6">
          {owner ? (
            <section
              id="logo"
              aria-labelledby="logo-title"
              className="flex scroll-mt-6 flex-col gap-4"
            >
              <h2
                id="logo-title"
                className="font-display text-lg font-bold text-navy"
              >
                Logo
              </h2>
              <Card className="p-5">
                <LogoForm name={company.name} logoUrl={company.logoUrl} />
              </Card>
            </section>
          ) : null}

          <section
            id="equipe"
            aria-labelledby="team-title"
            className="flex scroll-mt-6 flex-col gap-4"
          >
            <h2
              id="team-title"
              className="font-display text-lg font-bold text-navy"
            >
              Équipe
            </h2>
            <Card className="flex flex-col gap-4 p-5">
              <ul className="flex flex-col divide-y divide-line">
                {team.members.map((m) => (
                  <li
                    key={m.id}
                    className="flex min-h-14 items-center justify-between gap-3 py-2"
                  >
                    <div>
                      <p className="font-semibold text-navy">
                        {m.isMe ? `${m.name ?? "Toi"} (toi)` : "Collègue"}
                      </p>
                      <p className="text-sm text-muted">
                        {m.jobTitle ??
                          (m.role === "owner"
                            ? "Responsable du compte"
                            : "Membre")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Chip tone={m.role === "owner" ? "dark" : "neutral"}>
                        {m.role === "owner" ? "Responsable" : "Membre"}
                      </Chip>
                      {owner && !m.isMe ? (
                        <form action={removeMember}>
                          <input type="hidden" name="id" value={m.id} />
                          <button
                            type="submit"
                            className="min-h-11 px-2 text-sm font-semibold text-[#b3262b] underline"
                          >
                            Retirer
                          </button>
                        </form>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
              {team.invitations.length ? (
                <div className="flex flex-col gap-2">
                  <h3 className="text-sm font-bold text-navy">
                    Invitations en attente
                  </h3>
                  <ul className="flex flex-col gap-2">
                    {team.invitations.map((i) => (
                      <li
                        key={i.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-field bg-bg px-3 py-2"
                      >
                        <span className="break-all text-navy">{i.email}</span>
                        {owner ? (
                          <form action={cancelInvitation}>
                            <input type="hidden" name="id" value={i.id} />
                            <button
                              type="submit"
                              className="min-h-11 px-2 text-sm font-semibold text-navy underline"
                            >
                              Annuler
                            </button>
                          </form>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {owner ? <InviteForm /> : null}
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
}
