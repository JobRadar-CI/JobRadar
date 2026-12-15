"use client";

import { useEffect, useState } from "react";
import { ExternalLink, RefreshCw, WifiOff } from "lucide-react";
import { RadarMark } from "@/components/ui/Logo";
import { hasSalary, salaryLabel } from "@/lib/jobs/display";
import { idbAvailable, kvGet } from "@/lib/offline/idb";
import { useOnline } from "@/lib/offline/use-online";
import {
  freshnessLabel,
  offlineSnapshotSchema,
  safeExternalUrl,
  type OfflineSnapshot,
} from "@/lib/offline/snapshot";

type State =
  | { status: "loading" }
  | { status: "empty" }
  | { status: "ready"; data: OfflineSnapshot };

const period = (start: string | null, end: string | null, current: boolean) =>
  [start, current ? "aujourd’hui" : end].filter(Boolean).join(" – ");

/** Saved offers and last CV, read from the phone only (works in airplane mode). */
export function OfflineView() {
  const [state, setState] = useState<State>({ status: "loading" });
  const online = useOnline();

  useEffect(() => {
    (async () => {
      const raw = idbAvailable()
        ? await kvGet("snapshot").catch(() => undefined)
        : undefined;
      const parsed = offlineSnapshotSchema.safeParse(raw);
      setState(
        parsed.success
          ? { status: "ready", data: parsed.data }
          : { status: "empty" },
      );
    })();
  }, []);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-5 px-4 pt-6 pb-12">
      <header className="flex items-center gap-3">
        <RadarMark size={40} />
        <div>
          <p className="font-display text-xl font-extrabold text-navy">
            JobRadar
          </p>
          <p className="text-sm text-muted">Mode hors ligne</p>
        </div>
      </header>

      <div
        role="status"
        className="flex items-start gap-3 rounded-card border border-line bg-white p-4 text-navy"
      >
        <WifiOff aria-hidden="true" size={22} className="mt-0.5 shrink-0" />
        <div className="flex flex-col items-start gap-3">
          <p>
            {online
              ? "Le réseau est revenu. Tu peux retrouver toute l’application."
              : "Pas de réseau pour le moment. Voici ce qui est gardé sur ton téléphone."}
          </p>
          <a
            href="/accueil"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-navy px-5 font-bold text-white"
          >
            <RefreshCw aria-hidden="true" size={18} />
            {online ? "Retour à l’accueil" : "Réessayer"}
          </a>
        </div>
      </div>

      {state.status === "loading" ? (
        <p className="text-muted">Chargement…</p>
      ) : state.status === "empty" ? (
        <p className="rounded-card border border-mint-200 bg-mint-100 p-4 text-navy">
          Rien n’est encore gardé sur ce téléphone. Ouvre JobRadar une fois avec
          du réseau : tes offres gardées et ton CV seront ensuite consultables
          ici, même sans connexion.
        </p>
      ) : (
        <>
          <p className="text-sm text-muted">
            Copie mise à jour {freshnessLabel(state.data.savedAt)}.
          </p>

          <section
            aria-labelledby="offline-jobs"
            className="flex flex-col gap-3"
          >
            <h1
              id="offline-jobs"
              className="font-display text-2xl font-extrabold text-navy"
            >
              Mes offres gardées ({state.data.jobs.length})
            </h1>
            {state.data.jobs.length === 0 ? (
              <p className="text-muted">
                Touche le cœur d’une offre pour la retrouver ici, même sans
                réseau.
              </p>
            ) : (
              <ul className="grid gap-3 lg:grid-cols-2">
                {state.data.jobs.map((job) => {
                  const apply = safeExternalUrl(job.applyUrl);
                  return (
                    <li
                      key={job.id}
                      className="rounded-card border border-line bg-white p-4"
                    >
                      <details>
                        <summary className="cursor-pointer list-none">
                          <span className="block font-bold text-navy">
                            {job.title}
                          </span>
                          <span className="block text-sm text-muted">
                            {[job.company, job.city]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                          <span className="mt-1 block text-sm text-navy">
                            {[
                              job.contractType,
                              hasSalary(job.salaryMin, job.salaryMax)
                                ? salaryLabel(job.salaryMin, job.salaryMax)
                                : null,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                          <span className="mt-2 inline-block text-sm font-semibold text-blue underline">
                            Lire l’annonce
                          </span>
                        </summary>
                        {job.description ? (
                          <p className="mt-3 text-[15px] whitespace-pre-line text-navy">
                            {job.description}
                          </p>
                        ) : null}
                        {apply ? (
                          <a
                            href={apply}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-3 inline-flex min-h-11 items-center gap-2 font-semibold text-blue underline"
                          >
                            Voir l’annonce d’origine (réseau nécessaire)
                            <ExternalLink aria-hidden="true" size={16} />
                          </a>
                        ) : null}
                      </details>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-labelledby="offline-cv" className="flex flex-col gap-3">
            <h2
              id="offline-cv"
              className="font-display text-2xl font-extrabold text-navy"
            >
              Mon CV
            </h2>
            {state.data.cv ? (
              <article className="flex flex-col gap-4 rounded-card border border-line bg-white p-4 text-navy">
                <div>
                  <p className="font-display text-xl font-bold">
                    {state.data.cv.identity.fullName ??
                      state.data.firstName ??
                      "Mon CV"}
                  </p>
                  {state.data.cv.headline ? (
                    <p className="font-semibold text-mint-700">
                      {state.data.cv.headline}
                    </p>
                  ) : null}
                  <p className="text-sm text-muted">
                    {[
                      state.data.cv.identity.city,
                      state.data.cv.identity.phone,
                      state.data.cv.identity.email,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                {state.data.cv.summary ? <p>{state.data.cv.summary}</p> : null}
                {state.data.cv.experiences.length ? (
                  <div>
                    <h3 className="mb-2 font-bold">Expériences</h3>
                    <ul className="flex flex-col gap-3">
                      {state.data.cv.experiences.map((xp, i) => (
                        <li key={i}>
                          <p className="font-semibold">
                            {xp.title}
                            {xp.company ? ` · ${xp.company}` : ""}
                          </p>
                          <p className="text-sm text-muted">
                            {[period(xp.start, xp.end, xp.current), xp.city]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                          {xp.bullets.length ? (
                            <ul className="mt-1 list-disc pl-5 text-[15px]">
                              {xp.bullets.map((b, j) => (
                                <li key={j}>{b}</li>
                              ))}
                            </ul>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {state.data.cv.education.length ? (
                  <div>
                    <h3 className="mb-2 font-bold">Formation</h3>
                    <ul className="flex flex-col gap-1">
                      {state.data.cv.education.map((ed, i) => (
                        <li key={i}>
                          {ed.degree}
                          {ed.school ? ` · ${ed.school}` : ""}
                          {ed.year ? ` (${ed.year})` : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {state.data.cv.skills.length ? (
                  <div>
                    <h3 className="mb-2 font-bold">Compétences</h3>
                    <p>{state.data.cv.skills.join(" · ")}</p>
                  </div>
                ) : null}
                {state.data.cv.languages.length ? (
                  <div>
                    <h3 className="mb-2 font-bold">Langues</h3>
                    <p>{state.data.cv.languages.join(" · ")}</p>
                  </div>
                ) : null}
              </article>
            ) : (
              <p className="text-muted">
                Ton CV apparaîtra ici après l’avoir déposé dans JobRadar.
              </p>
            )}
          </section>
        </>
      )}
    </main>
  );
}
