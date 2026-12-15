import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, CalendarClock, Eye, Pencil, Users } from "lucide-react";
import { z } from "zod";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { JobStatusChip } from "@/components/features/recruiters/JobStatusChip";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { jobAction } from "@/lib/recruiters/job-actions";
import { candidateCounts } from "@/lib/recruiters/candidates";
import { getCompanyJob } from "@/lib/recruiters/jobs";
import {
  APPLY_MODES,
  FEES_MESSAGE,
  WORK_MODES,
} from "@/lib/recruiters/jobs-schema";
import { requireRecruiter } from "@/lib/recruiters/queries";

export const metadata: Metadata = { title: "Offre" };

const OK: Record<string, { text: string; tone: "ok" | "ko" }> = {
  brouillon: { text: "Brouillon enregistré.", tone: "ok" },
  publiee: {
    text: "Ton offre est en ligne : les candidats peuvent la voir dès maintenant.",
    tone: "ok",
  },
  soumise: {
    text: "Offre envoyée en validation. Notre équipe la vérifie, en général sous 1 jour ouvré.",
    tone: "ok",
  },
  cloturee: {
    text: "Offre clôturée : elle n’apparaît plus aux candidats.",
    tone: "ok",
  },
  prolongee: { text: "Offre prolongée de 15 jours.", tone: "ok" },
  retiree: {
    text: "Offre retirée de la validation : elle repasse en brouillon.",
    tone: "ok",
  },
  frais: { text: FEES_MESSAGE, tone: "ko" },
  "0": { text: "L’action n’a pas marché. Réessaie.", tone: "ko" },
};

const dateFr = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "—";
const money = (n: number | null) =>
  n == null ? null : `${n.toLocaleString("fr-FR")} FCFA`;

function ActionButton({
  jobId,
  action,
  children,
  variant = "secondary",
}: {
  jobId: string;
  action: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "ghost";
}) {
  return (
    <form action={jobAction}>
      <input type="hidden" name="jobId" value={jobId} />
      <input type="hidden" name="action" value={action} />
      <SubmitButton pendingLabel="…" variant={variant}>
        {children}
      </SubmitButton>
    </form>
  );
}

/** M5 · One offer: status, numbers, actions and a link to its candidates. */
export default async function RecruiterJobPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string }>;
}) {
  const [{ id }, { ok }] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();
  const space = await requireRecruiter();
  const job = await getCompanyJob(space, id);
  if (!job) notFound();
  const applications = (await candidateCounts(space)).perJob.get(job.id) ?? 0;
  const message = ok ? OK[ok] : undefined;
  const salary = [money(job.salaryMin), money(job.salaryMax)]
    .filter(Boolean)
    .join(" – ");
  const editable = job.status !== "closed";

  return (
    <div className="-mx-4 -mt-5 flex flex-col gap-4 lg:-mx-8 lg:-mt-8">
      <ScreenHeader
        title="Offre"
        backHref="/recrutement/offres"
        actions={
          editable ? (
            <Link
              href={`/recrutement/offres/${job.id}/modifier`}
              className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 font-semibold text-navy hover:bg-bg"
            >
              <Pencil aria-hidden="true" className="size-4" /> Modifier
            </Link>
          ) : undefined
        }
      />
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 lg:px-0">
        {message ? (
          <p
            role={message.tone === "ok" ? "status" : "alert"}
            className={
              message.tone === "ok"
                ? "rounded-field bg-mint-100 px-4 py-3 font-semibold text-mint-700"
                : "rounded-field bg-danger-50 px-4 py-3 font-semibold text-[#b3262b]"
            }
          >
            {message.text}
          </p>
        ) : null}

        <header className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <JobStatusChip status={job.status} expired={job.expired} />
            {job.contractType ? <Chip>{job.contractType}</Chip> : null}
            {job.workMode ? (
              <Chip>{WORK_MODES[job.workMode as keyof typeof WORK_MODES]}</Chip>
            ) : null}
          </div>
          <h1 className="font-display text-[26px] leading-tight font-extrabold text-navy lg:text-3xl">
            {job.title}
          </h1>
          <p className="text-muted">
            {[job.city, salary || "Salaire non précisé"]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </header>

        {job.status === "rejected" && job.rejectionReason ? (
          <Card
            role="alert"
            className="flex gap-3 border-danger/30 bg-danger-50"
          >
            <AlertTriangle
              aria-hidden="true"
              className="mt-0.5 size-6 shrink-0 text-[#b3262b]"
            />
            <div>
              <p className="font-bold text-navy">
                Offre refusée par notre équipe
              </p>
              <p className="text-navy/80">Motif : {job.rejectionReason}</p>
              <p className="text-sm text-navy/80">
                Modifie-la puis soumets-la à nouveau.
              </p>
            </div>
          </Card>
        ) : null}
        {job.status === "submitted" ? (
          <Card className="border-warn/40 bg-warn-50">
            <p className="text-navy">
              En validation depuis le {dateFr(job.submittedAt)}.{" "}
              {space.company.status !== "verified"
                ? "Elle sera publiée après la vérification de ton entreprise."
                : "Notre équipe la vérifie, en général sous 1 jour ouvré."}
            </p>
          </Card>
        ) : null}

        <ul className="grid grid-cols-3 gap-3">
          <li>
            <Card className="flex flex-col gap-1 p-4">
              <Eye aria-hidden="true" className="size-5 text-muted" />
              <p className="font-display text-2xl font-extrabold text-navy">
                {job.views}
              </p>
              <p className="text-sm text-muted">vues</p>
            </Card>
          </li>
          <li>
            <Link
              href={`/recrutement/candidats?offre=${job.id}`}
              className="block h-full"
            >
              <Card className="flex h-full flex-col gap-1 p-4 transition-shadow hover:shadow-md">
                <Users aria-hidden="true" className="size-5 text-muted" />
                <p className="font-display text-2xl font-extrabold text-navy">
                  {applications}
                </p>
                <p className="text-sm font-semibold text-blue">
                  candidature{applications > 1 ? "s" : ""}
                </p>
              </Card>
            </Link>
          </li>
          <li>
            <Card className="flex flex-col gap-1 p-4">
              <CalendarClock aria-hidden="true" className="size-5 text-muted" />
              <p className="font-display text-base leading-8 font-extrabold text-navy">
                {job.expiresAt
                  ? new Date(job.expiresAt).toLocaleDateString("fr-FR", {
                      day: "numeric",
                      month: "short",
                    })
                  : "—"}
              </p>
              <p className="text-sm text-muted">date limite</p>
            </Card>
          </li>
        </ul>

        <section aria-label="Actions" className="flex flex-wrap gap-2">
          {job.status === "draft" || job.status === "rejected" ? (
            <ActionButton jobId={job.id} action="submit" variant="primary">
              {space.company.status === "verified"
                ? "Publier"
                : "Soumettre à validation"}
            </ActionButton>
          ) : null}
          {job.status === "submitted" ? (
            <ActionButton jobId={job.id} action="withdraw">
              Retirer de la validation
            </ActionButton>
          ) : null}
          {job.status === "published" ? (
            <ActionButton jobId={job.id} action="extend">
              Prolonger de 15 jours
            </ActionButton>
          ) : null}
          {job.status === "published" || job.status === "submitted" ? (
            <ActionButton jobId={job.id} action="close">
              Clôturer
            </ActionButton>
          ) : null}
          <ActionButton jobId={job.id} action="duplicate" variant="ghost">
            Dupliquer
          </ActionButton>
          {job.status === "draft" || job.status === "rejected" ? (
            <ActionButton jobId={job.id} action="delete" variant="ghost">
              Supprimer
            </ActionButton>
          ) : null}
        </section>

        <Card className="flex flex-col gap-4 p-5">
          <section>
            <h2 className="font-bold text-navy">Description</h2>
            <p className="mt-1 whitespace-pre-line text-navy/90">
              {job.description}
            </p>
          </section>
          {job.missions ? (
            <section>
              <h2 className="font-bold text-navy">Missions</h2>
              <p className="mt-1 whitespace-pre-line text-navy/90">
                {job.missions}
              </p>
            </section>
          ) : null}
          {job.requirements ? (
            <section>
              <h2 className="font-bold text-navy">Profil recherché</h2>
              <p className="mt-1 whitespace-pre-line text-navy/90">
                {job.requirements}
              </p>
            </section>
          ) : null}
          {job.skills.length ? (
            <div className="flex flex-wrap gap-2">
              {job.skills.map((s) => (
                <Chip key={s} tone="mint">
                  {s}
                </Chip>
              ))}
            </div>
          ) : null}
          <section>
            <h2 className="font-bold text-navy">Candidature</h2>
            <p className="mt-1 text-navy/90">
              {
                APPLY_MODES[
                  (job.applyMode ?? "jobradar") as keyof typeof APPLY_MODES
                ]
              }
              {job.applyEmail
                ? ` : ${job.applyEmail}`
                : job.applyUrl
                  ? ` : ${job.applyUrl}`
                  : ""}
            </p>
            {job.questions.length ? (
              <ul className="mt-2 list-disc pl-5 text-navy/90">
                {job.questions.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            ) : null}
          </section>
        </Card>
      </div>
    </div>
  );
}
