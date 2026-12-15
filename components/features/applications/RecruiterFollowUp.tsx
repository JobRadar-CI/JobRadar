import { CalendarDays, Check, MapPin } from "lucide-react";
import { Card } from "@/components/ui/Card";
import type { ApplicationDetail } from "@/lib/applications/queries";

const STEPS = [
  { key: "sent", label: "Envoyée" },
  { key: "seen", label: "Vue" },
  { key: "shortlisted", label: "Retenue" },
  { key: "interview", label: "Entretien" },
  { key: "offer", label: "Offre" },
] as const;

function reached(app: ApplicationDetail): number {
  switch (app.recruiterStage) {
    case "shortlisted":
      return 2;
    case "interview":
      return 3;
    case "offer":
    case "hired":
      return 4;
    default:
      return app.recruiterSeenAt ? 1 : 0;
  }
}

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Abidjan",
  });

/** M5 · The recruiter's progress on an application sent through JobRadar. */
export function RecruiterFollowUp({ app }: { app: ApplicationDetail }) {
  const step = reached(app);
  const rejected = app.recruiterStage === "rejected";
  return (
    <Card className="flex flex-col gap-4 border border-line">
      <h2 className="font-bold text-navy">Suivi par le recruteur</h2>
      {rejected ? (
        <p className="text-navy">
          Le recruteur n’a pas retenu ta candidature cette fois. Ne te décourage
          pas : Radar continue de te proposer des offres.
        </p>
      ) : (
        <ol className="grid grid-cols-5 gap-1" aria-label="Étapes">
          {STEPS.map((s, i) => (
            <li
              key={s.key}
              className="flex flex-col items-center gap-1 text-center"
            >
              <span
                aria-hidden="true"
                className={
                  i <= step
                    ? "flex size-8 items-center justify-center rounded-full bg-mint text-navy"
                    : "flex size-8 items-center justify-center rounded-full border-2 border-line bg-white"
                }
              >
                {i <= step ? <Check size={16} /> : null}
              </span>
              <span
                className={
                  i <= step
                    ? "text-xs font-semibold text-navy"
                    : "text-xs text-muted"
                }
              >
                {s.label}
                <span className="sr-only">
                  {i <= step ? " (fait)" : " (à venir)"}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
      {app.recruiterStage === "hired" ? (
        <p className="font-semibold text-mint-700">
          Félicitations, l’entreprise confirme ton embauche !
        </p>
      ) : null}
      {app.recruiterStage === "interview" && app.interviewAt ? (
        <div className="rounded-field bg-mint-100 p-4 text-navy">
          <p className="font-bold">Entretien proposé</p>
          <p className="mt-1 flex items-center gap-2">
            <CalendarDays aria-hidden="true" size={18} />
            {dateTime(app.interviewAt)}
          </p>
          {app.interviewPlace ? (
            <p className="mt-1 flex items-center gap-2">
              <MapPin aria-hidden="true" size={18} />
              {app.interviewPlace}
            </p>
          ) : null}
        </div>
      ) : null}
      {app.messages.length ? (
        <section
          aria-label="Messages du recruteur"
          className="flex flex-col gap-2"
        >
          <h3 className="font-semibold text-navy">Messages du recruteur</h3>
          {app.messages.map((m) => (
            <article key={m.id} className="rounded-card bg-bg p-3">
              <p className="whitespace-pre-line text-navy">{m.body}</p>
              <p className="mt-1 text-sm text-muted">
                {new Date(m.createdAt).toLocaleDateString("fr-FR", {
                  day: "numeric",
                  month: "long",
                  timeZone: "Africa/Abidjan",
                })}
              </p>
            </article>
          ))}
        </section>
      ) : (
        <p className="text-sm text-muted">
          Les messages du recruteur apparaîtront ici.
        </p>
      )}
    </Card>
  );
}
