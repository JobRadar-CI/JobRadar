import type { Metadata } from "next";
import { ActionResult } from "@/components/features/admin/ActionResult";
import { Card } from "@/components/ui/Card";
import {
  createAnnouncementAction,
  endAnnouncementAction,
} from "@/lib/admin/announcement-actions";
import { requireStaff } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Annonces" };

const field =
  "min-h-11 w-full rounded-field border border-line bg-white px-3 text-base text-navy";
const when = (iso: string) =>
  new Date(iso).toLocaleString("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Africa/Abidjan",
  });

/** The announcements on screen right now. */
function liveOnes<T extends { starts_at: string; ends_at: string }>(rows: T[]) {
  const now = Date.now();
  return rows.filter(
    (r) =>
      new Date(r.starts_at).getTime() <= now &&
      new Date(r.ends_at).getTime() > now,
  );
}

/** M10 · Site-wide announcement banner (maintenance, payments opening...). */
export default async function AdminAnnouncements({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; code?: string }>;
}) {
  const s = await requireStaff("announcements");
  const { ok, code } = await searchParams;
  const { data: rows } = await s.db
    .from("announcements")
    .select("id, message, tone, link_href, link_label, starts_at, ends_at")
    .order("starts_at", { ascending: false })
    .limit(30);
  const live = liveOnes(rows ?? []);

  return (
    <>
      <h1 className="font-display text-3xl font-extrabold text-navy">
        Annonces
      </h1>
      <ActionResult ok={ok} code={code} />
      <p className="text-navy">
        Un bandeau en haut de toutes les pages (site, espace candidat, espace
        recruteur). Si plusieurs annonces sont en cours, la plus récente
        s’affiche. Chaque visiteur peut la fermer.
      </p>

      <Card>
        <h2 className="mb-3 font-display text-xl font-bold text-navy">
          Nouvelle annonce
        </h2>
        <form action={createAnnouncementAction} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="message"
              className="text-sm font-semibold text-navy"
            >
              Message (200 caractères au plus)
            </label>
            <textarea
              id="message"
              name="message"
              required
              minLength={5}
              maxLength={200}
              rows={2}
              className="rounded-field border border-line bg-white px-3 py-2 text-base text-navy"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="tone" className="text-sm font-semibold text-navy">
                Couleur
              </label>
              <select
                id="tone"
                name="tone"
                defaultValue="info"
                className={field}
              >
                <option value="info">Verte (information)</option>
                <option value="warning">Orange (attention)</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="days" className="text-sm font-semibold text-navy">
                Durée (jours)
              </label>
              <input
                id="days"
                name="days"
                type="number"
                min={1}
                max={60}
                defaultValue={3}
                className={field}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="linkHref"
                className="text-sm font-semibold text-navy"
              >
                Lien (facultatif, page du site)
              </label>
              <input
                id="linkHref"
                name="linkHref"
                placeholder="/aide"
                pattern="/[A-Za-z0-9/_?=&%\-]{0,200}"
                className={field}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="linkLabel"
                className="text-sm font-semibold text-navy"
              >
                Texte du lien
              </label>
              <input
                id="linkLabel"
                name="linkLabel"
                maxLength={40}
                placeholder="En savoir plus"
                className={field}
              />
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex min-h-11 items-center justify-center self-start rounded-full bg-navy px-6 font-bold text-white"
          >
            Publier l’annonce
          </button>
        </form>
      </Card>

      <Card>
        <h2 className="mb-3 font-display text-xl font-bold text-navy">
          En cours ({live.length})
        </h2>
        {!rows?.length ? (
          <p className="text-muted">Aucune annonce pour le moment.</p>
        ) : (
          <ul className="flex flex-col">
            {rows.map((r) => {
              const isLive = live.some((l) => l.id === r.id);
              return (
                <li
                  key={r.id}
                  className="flex flex-wrap items-start justify-between gap-3 border-t border-line py-3 first:border-t-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-navy">
                      <span
                        aria-hidden="true"
                        className={`mr-2 inline-block size-3 rounded-full ${
                          r.tone === "warning" ? "bg-warn" : "bg-mint-600"
                        }`}
                      />
                      {r.message}
                    </p>
                    <p className="text-sm text-muted">
                      {isLive ? "En cours" : "Terminée"} · du{" "}
                      {when(r.starts_at)} au {when(r.ends_at)}
                      {r.link_href ? ` · lien ${r.link_href}` : ""}
                    </p>
                  </div>
                  {isLive ? (
                    <form action={endAnnouncementAction}>
                      <input type="hidden" name="id" value={r.id} />
                      <button
                        type="submit"
                        className="inline-flex min-h-11 items-center rounded-full border border-line px-4 font-semibold text-navy hover:bg-bg"
                      >
                        Arrêter
                      </button>
                    </form>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
