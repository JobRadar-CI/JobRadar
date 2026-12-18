import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { setCompanyStatusAction } from "@/lib/admin/actions";
import { requireStaff } from "@/lib/admin/guard";
import { COMPANY_SIZES } from "@/lib/recruiters/schema";

export const metadata: Metadata = { title: "Entreprises" };

const DONE: Record<string, string> = {
  verified: "Entreprise vérifiée : elle porte maintenant le badge.",
  rejected: "Entreprise refusée. Le recruteur voit le motif.",
  pending: "Entreprise remise en vérification.",
  motif: "Indique un motif pour refuser une entreprise.",
  "0": "L’action n’a pas marché. Réessaie.",
};

const STATUS = {
  pending: { label: "En vérification", tone: "warn" },
  verified: { label: "Vérifiée", tone: "mint" },
  rejected: { label: "Refusée", tone: "danger" },
} as const;

/** M4 · Company verification queue. */
export default async function AdminCompanies({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string }>;
}) {
  const s = await requireStaff("companies");
  const { ok } = await searchParams;
  const { data } = await s.db
    .from("companies")
    .select(
      "id, name, slug, sector, size, city, website, rccm, status, rejection_reason, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(100);
  const companies = data ?? [];
  const pending = companies.filter((c) => c.status === "pending");
  const others = companies.filter((c) => c.status !== "pending");

  const row = (c: (typeof companies)[number]) => {
    const status = STATUS[c.status as keyof typeof STATUS] ?? STATUS.pending;
    return (
      <li
        key={c.id}
        className="flex flex-col gap-3 border-t border-line py-4 first:border-t-0"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-bold text-navy">
              {c.status === "verified" ? (
                <Link href={`/entreprises/${c.slug}`} className="underline">
                  {c.name}
                </Link>
              ) : (
                c.name
              )}
            </p>
            <p className="text-sm text-muted">
              {[
                c.sector,
                c.city,
                COMPANY_SIZES.find((x) => x.value === c.size)?.label,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p className="text-sm text-muted">
              RCCM : {c.rccm ?? "non indiqué"} · Site :{" "}
              {c.website ? (
                <a
                  href={c.website}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="text-blue underline"
                >
                  {c.website}
                </a>
              ) : (
                "non indiqué"
              )}{" "}
              · Créée le {new Date(c.created_at).toLocaleDateString("fr-FR")}
            </p>
            {c.rejection_reason ? (
              <p className="text-sm text-danger">
                Motif : {c.rejection_reason}
              </p>
            ) : null}
          </div>
          <Chip tone={status.tone}>{status.label}</Chip>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          {c.status !== "verified" ? (
            <form action={setCompanyStatusAction}>
              <input type="hidden" name="companyId" value={c.id} />
              <input type="hidden" name="status" value="verified" />
              <SubmitButton pendingLabel="…">Vérifier</SubmitButton>
            </form>
          ) : null}
          {c.status !== "rejected" ? (
            <form
              action={setCompanyStatusAction}
              className="flex flex-wrap items-end gap-2"
            >
              <input type="hidden" name="companyId" value={c.id} />
              <input type="hidden" name="status" value="rejected" />
              <label className="flex flex-col gap-1 text-sm font-semibold text-navy">
                Motif du refus
                <input
                  name="reason"
                  maxLength={500}
                  placeholder="Ex. RCCM introuvable"
                  className="min-h-12 rounded-field border border-line bg-white px-3 text-base font-normal"
                />
              </label>
              <SubmitButton pendingLabel="…" variant="secondary">
                Refuser
              </SubmitButton>
            </form>
          ) : (
            <form action={setCompanyStatusAction}>
              <input type="hidden" name="companyId" value={c.id} />
              <input type="hidden" name="status" value="pending" />
              <SubmitButton pendingLabel="…" variant="secondary">
                Remettre en vérification
              </SubmitButton>
            </form>
          )}
        </div>
      </li>
    );
  };

  return (
    <>
      <h1 className="font-display text-3xl font-extrabold text-navy">
        Entreprises
      </h1>
      {ok && DONE[ok] ? (
        <p
          role="status"
          className="rounded-card border border-mint-200 bg-mint-100 p-4 text-navy"
        >
          {DONE[ok]}
        </p>
      ) : null}
      <Card>
        <h2 className="mb-1 font-display text-xl font-bold text-navy">
          À vérifier ({pending.length})
        </h2>
        <p className="mb-3 text-sm text-muted">
          Vérifie la raison sociale (RCCM, site, appel si besoin) avant de
          valider. Une entreprise vérifiée porte le badge sur sa page et ses
          offres.
        </p>
        {pending.length ? (
          <ul className="flex flex-col">{pending.map(row)}</ul>
        ) : (
          <p className="text-muted">Rien à vérifier pour le moment.</p>
        )}
      </Card>
      {others.length ? (
        <Card>
          <h2 className="mb-3 font-display text-xl font-bold text-navy">
            Déjà traitées
          </h2>
          <ul className="flex flex-col">{others.map(row)}</ul>
        </Card>
      ) : null}
    </>
  );
}
