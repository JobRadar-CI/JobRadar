import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, Mail, MapPin, Phone } from "lucide-react";
import { z } from "zod";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { CvPreview } from "@/components/features/cv/CvPreview";
import { MessageComposer } from "@/components/features/recruiters/MessageComposer";
import { NoteForm } from "@/components/features/recruiters/NoteForm";
import { StageControl } from "@/components/features/recruiters/StageControl";
import { Card } from "@/components/ui/Card";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { getCandidate } from "@/lib/recruiters/candidates";
import { requireRecruiter } from "@/lib/recruiters/queries";

export const metadata: Metadata = { title: "Candidat" };

const dateFr = (iso: string) =>
  new Date(iso).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    timeZone: "Africa/Abidjan",
  });

/** M5 · Candidate sheet: shared CV (read-only), letter, answers, pipeline, messages. */
export default async function CandidatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const space = await requireRecruiter();
  const found = await getCandidate(space, id);
  if (!found) notFound();
  const { candidate: c, messages } = found;

  return (
    <div className="-mx-4 -mt-5 flex flex-col gap-4 lg:-mx-8 lg:-mt-8">
      <ScreenHeader
        title="Candidat"
        backHref={`/recrutement/candidats?offre=${c.jobId}`}
      />
      <div className="mx-auto grid w-full max-w-5xl gap-4 px-4 pb-6 lg:grid-cols-[1fr_360px] lg:px-0">
        <div className="flex min-w-0 flex-col gap-4">
          <Card className="flex flex-col gap-4 p-5">
            <div className="flex items-center gap-4">
              {c.score !== null ? (
                <ScoreRing score={c.score} size={72} className="shrink-0" />
              ) : null}
              <div className="min-w-0">
                <h1 className="font-display text-2xl leading-tight font-extrabold text-navy">
                  {c.name}
                </h1>
                <p className="text-muted">
                  {c.headline ?? "Candidat"} · pour « {c.jobTitle} »
                </p>
                <p className="text-sm text-muted">
                  Candidature reçue le {dateFr(c.sharedAt)}
                </p>
              </div>
            </div>
            {c.reasons.length ? (
              <ul className="flex flex-col gap-1 border-t border-dashed border-line pt-3">
                {c.reasons.map((r) => (
                  <li key={r.text} className="flex items-start gap-2 text-navy">
                    {r.ok ? (
                      <Check
                        aria-label="Atout"
                        size={18}
                        className="mt-0.5 shrink-0 text-mint-700"
                      />
                    ) : (
                      <span
                        aria-label="À noter"
                        className="w-[18px] shrink-0 text-center font-bold text-[#9a5b00]"
                      >
                        !
                      </span>
                    )}
                    <span>{r.text}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            <ul className="flex flex-col gap-1 text-navy">
              {c.phone ? (
                <li>
                  <a
                    href={`tel:${c.phone}`}
                    className="inline-flex min-h-11 items-center gap-2 font-semibold text-blue"
                  >
                    <Phone aria-hidden="true" size={18} /> {c.phone}
                  </a>
                </li>
              ) : null}
              {c.email ? (
                <li>
                  <a
                    href={`mailto:${c.email}`}
                    className="inline-flex min-h-11 items-center gap-2 font-semibold break-all text-blue"
                  >
                    <Mail aria-hidden="true" size={18} /> {c.email}
                  </a>
                </li>
              ) : null}
              {c.city ? (
                <li className="flex items-center gap-2">
                  <MapPin aria-hidden="true" size={18} /> {c.city}
                </li>
              ) : null}
            </ul>
          </Card>

          {c.answers.length ? (
            <Card className="flex flex-col gap-3 p-5">
              <h2 className="font-bold text-navy">Réponses à tes questions</h2>
              {c.answers.map((a) => (
                <div key={a.question}>
                  <p className="font-semibold text-navy">{a.question}</p>
                  <p className="whitespace-pre-line text-navy/90">{a.answer}</p>
                </div>
              ))}
            </Card>
          ) : null}

          {c.coverLetter ? (
            <Card className="p-5">
              <h2 className="mb-2 font-bold text-navy">Lettre de motivation</h2>
              <p className="whitespace-pre-line text-navy/90">
                {c.coverLetter}
              </p>
            </Card>
          ) : null}

          <section aria-label="CV du candidat" className="flex flex-col gap-2">
            <h2 className="font-bold text-navy">CV (lecture seule)</h2>
            {c.cv ? (
              <CvPreview
                profile={c.cv}
                changes={[]}
                template="clair"
                label={`CV de ${c.name}`}
              />
            ) : (
              <p className="text-muted">CV indisponible.</p>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-4">
          <Card className="p-5">
            <StageControl
              inboundId={c.id}
              stage={c.stage}
              interviewPlace={c.interviewPlace}
            />
          </Card>
          <Card className="p-5">
            <NoteForm inboundId={c.id} note={c.note} />
          </Card>
          <Card className="flex flex-col gap-3 p-5">
            <h2 className="font-bold text-navy">Messages</h2>
            {messages.length ? (
              <ul className="flex flex-col gap-2">
                {messages.map((m) => (
                  <li key={m.id} className="rounded-card bg-bg p-3">
                    <p className="whitespace-pre-line text-sm text-navy">
                      {m.body}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {dateFr(m.createdAt)} ·{" "}
                      {m.readAt ? "Lu" : "Pas encore lu"}
                    </p>
                  </li>
                ))}
              </ul>
            ) : null}
            <MessageComposer
              inboundId={c.id}
              candidate={c.name}
              job={c.jobTitle}
              company={space.company.name}
              interviewAt={c.interviewAt}
              interviewPlace={c.interviewPlace}
            />
          </Card>
        </aside>
      </div>
    </div>
  );
}
