import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { PROCESSING, TRANSFERS, isActive } from "@/lib/admin/compliance";
import { complianceSchema } from "@/lib/admin/compliance-stats";
import { requireStaff } from "@/lib/admin/guard";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Conformité" };

const pct = (part: number, total: number) =>
  total ? `${Math.round((part / total) * 100)} %` : "—";

/**
 * M10 · Compliance (admins only): ARTCI status, register of processing activities,
 * transfers outside the country, consents and account requests. Counts only.
 */
export default async function AdminCompliance() {
  const s = await requireStaff("compliance");
  const { data: raw } = await s.db.rpc("admin_compliance");
  const c = complianceSchema.safeParse(raw);

  return (
    <>
      <h1 className="font-display text-3xl font-extrabold text-navy">
        Conformité
      </h1>

      <Card
        className={
          LEGAL.artciDeclaration
            ? "border-mint-200 bg-mint-100"
            : "border-warn bg-warn-50"
        }
      >
        <h2 className="font-display text-xl font-bold text-navy">
          Déclaration ARTCI (loi n° 2013-450)
        </h2>
        <p className="text-navy">
          {LEGAL.artciDeclaration
            ? `Déclarée : ${LEGAL.artciDeclaration}.`
            : "À faire avant l’ouverture au public. Le registre et la liste des transferts ci-dessous servent de base au dossier."}
        </p>
        <p className="mt-1 text-sm text-muted">
          Politique de confidentialité mise à jour le {LEGAL.updatedAt} ·{" "}
          <Link href="/confidentialite" className="text-blue underline">
            la lire
          </Link>
        </p>
      </Card>

      {!c.success ? (
        <p role="alert" className="text-danger">
          Les chiffres n’ont pas pu être chargés.
        </p>
      ) : (
        <section
          aria-label="Consentements et demandes"
          className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6"
        >
          <Stat label="Comptes" value={c.data.users} />
          <Stat
            label="Accord pour l’analyse IA"
            value={c.data.consent_ai}
            hint={pct(c.data.consent_ai, c.data.users)}
          />
          <Stat
            label="Visibles des recruteurs"
            value={c.data.consent_visibility}
            hint={pct(c.data.consent_visibility, c.data.users)}
          />
          <Stat
            label="Données téléchargées (30 j)"
            value={c.data.exported_30d}
          />
          <Stat
            label="Comptes supprimés (30 j)"
            value={c.data.deleted_30d}
            hint={`${c.data.deleted_total} au total`}
          />
          <Stat label="CV stockés" value={c.data.cv_files} />
        </section>
      )}
      <p className="text-sm text-muted">
        Téléchargement et suppression des données se font en un clic dans le
        profil, sans intervention de l’équipe : il n’y a pas de demande à
        traiter à la main.
      </p>

      <Card className="overflow-x-auto">
        <h2 className="mb-3 font-display text-xl font-bold text-navy">
          Registre des traitements
        </h2>
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="py-2 font-semibold">Finalité</th>
              <th className="py-2 font-semibold">Données</th>
              <th className="py-2 font-semibold">Base</th>
              <th className="py-2 font-semibold">Conservation</th>
            </tr>
          </thead>
          <tbody>
            {PROCESSING.map((p) => (
              <tr
                key={p.purpose}
                className="border-t border-line align-top text-navy"
              >
                <th scope="row" className="py-2 pr-3 font-semibold">
                  {p.purpose}
                </th>
                <td className="py-2 pr-3">{p.data}</td>
                <td className="py-2 pr-3">{p.basis}</td>
                <td className="py-2">{p.retention}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="overflow-x-auto">
        <h2 className="mb-3 font-display text-xl font-bold text-navy">
          Transferts hors de Côte d’Ivoire
        </h2>
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="py-2 font-semibold">Prestataire</th>
              <th className="py-2 font-semibold">Rôle</th>
              <th className="py-2 font-semibold">Lieu</th>
              <th className="py-2 font-semibold">État</th>
            </tr>
          </thead>
          <tbody>
            {TRANSFERS.map((t) => {
              const on = isActive(t);
              return (
                <tr
                  key={t.provider}
                  className="border-t border-line align-top text-navy"
                >
                  <th scope="row" className="py-2 pr-3 font-semibold">
                    {t.provider}
                  </th>
                  <td className="py-2 pr-3">{t.role}</td>
                  <td className="py-2 pr-3">{t.location}</td>
                  <td className="py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        on ? "bg-mint-100 text-mint-700" : "bg-bg text-muted"
                      }`}
                    >
                      {on ? "Actif" : "Pas encore activé"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </>
  );
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: number;
  hint?: string;
}) {
  return (
    <div className="rounded-card border border-line bg-white p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="font-display text-2xl font-extrabold text-navy tabular-nums">
        {value}
      </p>
      {hint ? <p className="text-sm text-muted">{hint}</p> : null}
    </div>
  );
}
