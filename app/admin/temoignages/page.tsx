import type { Metadata } from "next";
import { ActionResult } from "@/components/features/admin/ActionResult";
import { Card } from "@/components/ui/Card";
import { requireStaff } from "@/lib/admin/guard";
import {
  createTestimonialAction,
  updateTestimonialAction,
} from "@/lib/admin/team-actions";

export const metadata: Metadata = { title: "Témoignages" };

const field =
  "min-h-11 w-full rounded-field border border-line bg-white px-3 text-base text-navy";

/** M10 · Real testimonials only, each with the date of the person's consent. */
export default async function AdminTestimonials({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; code?: string }>;
}) {
  const s = await requireStaff("testimonials");
  const { ok, code } = await searchParams;
  const { data: rows } = await s.db
    .from("testimonials")
    .select("id, full_name, city, role_label, quote, consent_at, published")
    .order("position")
    .order("created_at", { ascending: false });

  return (
    <>
      <h1 className="font-display text-3xl font-extrabold text-navy">
        Témoignages
      </h1>
      <ActionResult ok={ok} code={code} />
      <p className="text-navy">
        Les témoignages publiés apparaissent sur l’accueil. Jamais de faux
        témoignage : uniquement de vraies personnes qui ont donné leur accord
        écrit.
      </p>
      {rows?.length ? (
        <ul className="flex flex-col gap-3">
          {rows.map((t) => (
            <li key={t.id}>
              <Card className="flex flex-col gap-2">
                <blockquote className="text-navy">« {t.quote} »</blockquote>
                <p className="text-sm text-muted">
                  <strong className="text-navy">{t.full_name}</strong>
                  {[t.role_label, t.city]
                    .filter(Boolean)
                    .map((v) => ` · ${v}`)}{" "}
                  · accord du{" "}
                  {new Date(t.consent_at).toLocaleDateString("fr-FR")}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-sm font-semibold ${
                      t.published
                        ? "bg-mint-100 text-mint-700"
                        : "bg-bg text-muted"
                    }`}
                  >
                    {t.published ? "Publié" : "Non publié"}
                  </span>
                  {(t.published
                    ? ["unpublish", "delete"]
                    : ["publish", "delete"]
                  ).map((op) => (
                    <form key={op} action={updateTestimonialAction}>
                      <input type="hidden" name="id" value={t.id} />
                      <input type="hidden" name="op" value={op} />
                      <button
                        type="submit"
                        className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm font-semibold text-navy hover:bg-bg"
                      >
                        {op === "publish"
                          ? "Publier"
                          : op === "unpublish"
                            ? "Retirer de l’accueil"
                            : "Supprimer"}
                      </button>
                    </form>
                  ))}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <Card>
          <p className="text-muted">Aucun témoignage pour le moment.</p>
        </Card>
      )}
      <Card>
        <h2 className="font-display text-xl font-bold text-navy">
          Ajouter un témoignage
        </h2>
        <form
          action={createTestimonialAction}
          className="mt-4 grid gap-4 sm:grid-cols-2"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="t-name" className="text-sm font-semibold text-navy">
              Nom affiché
            </label>
            <input
              id="t-name"
              name="fullName"
              required
              maxLength={80}
              className={field}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="t-city" className="text-sm font-semibold text-navy">
              Ville (facultatif)
            </label>
            <input id="t-city" name="city" maxLength={60} className={field} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="t-role" className="text-sm font-semibold text-navy">
              Métier (facultatif)
            </label>
            <input
              id="t-role"
              name="roleLabel"
              maxLength={80}
              className={field}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="t-consent-at"
              className="text-sm font-semibold text-navy"
            >
              Date de l’accord
            </label>
            <input
              id="t-consent-at"
              name="consentAt"
              type="date"
              required
              className={field}
            />
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label
              htmlFor="t-quote"
              className="text-sm font-semibold text-navy"
            >
              Témoignage (10 à 400 caractères)
            </label>
            <textarea
              id="t-quote"
              name="quote"
              required
              minLength={10}
              maxLength={400}
              rows={3}
              className="rounded-field border border-line bg-white px-3 py-2 text-base text-navy"
            />
          </div>
          <label className="flex min-h-11 items-center gap-3 text-navy sm:col-span-2">
            <input type="checkbox" name="consent" required className="size-5" />
            La personne a donné son accord écrit pour cette publication.
          </label>
          <button
            type="submit"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-navy px-6 font-bold text-white sm:w-fit"
          >
            Enregistrer (non publié)
          </button>
        </form>
      </Card>
    </>
  );
}
