import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  Download,
  ExternalLink,
  FileText,
  Lightbulb,
  Mail,
  MessageCircle,
} from "lucide-react";
import { z } from "zod";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { CopyButton } from "@/components/features/applications/CopyButton";
import { RecruiterFollowUp } from "@/components/features/applications/RecruiterFollowUp";
import { buttonClasses, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import {
  markAppliedAction,
  markMessagesReadAction,
} from "@/lib/applications/actions";
import { statusChip } from "@/lib/applications/display";
import { getApplication, userSession } from "@/lib/applications/queries";
import type { ApplicationDrafts } from "@/lib/applications/schema";

export const metadata: Metadata = { title: "Préparer ma candidature" };

const VERSIONS = [
  { key: "standard", label: "Lettre" },
  { key: "court", label: "Plus court" },
  { key: "formel", label: "Plus formel" },
  { key: "whatsapp", label: "Version WhatsApp" },
  { key: "email", label: "Version e-mail" },
] as const;
type Version = (typeof VERSIONS)[number]["key"];
const versionSchema = z.enum([
  "standard",
  "court",
  "formel",
  "whatsapp",
  "email",
]);

function draftFor(
  d: ApplicationDrafts,
  v: Version,
): { title: string; text: string } {
  switch (v) {
    case "whatsapp":
      return { title: "Message WhatsApp", text: d.whatsapp };
    case "email":
      return {
        title: "E-mail",
        text: `Objet : ${d.email.subject}\n\n${d.email.body}`,
      };
    default:
      return { title: "Lettre de motivation", text: d.letters[v] };
  }
}

export default async function PreparePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ version?: string; ok?: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const app = await getApplication(id);
  if (!app) {
    if (!(await userSession()))
      redirect(`/connexion?next=/candidatures/${id}/preparer`);
    notFound();
  }
  const query = await searchParams;
  const version = versionSchema.catch("standard").parse(query.version);
  if (app.messages.some((m) => !m.readAt)) await markMessagesReadAction(app.id);
  const viaJobRadar =
    app.job?.applyMode === "jobradar" && app.channel !== "jobradar";
  const job = app.job;
  const drafts = app.drafts;
  const draft = drafts ? draftFor(drafts, version) : null;
  const isLetter =
    version === "standard" || version === "court" || version === "formel";
  const chip = statusChip(app);

  return (
    <>
      <ScreenHeader
        title={job ? `Candidature · ${job.title}` : "Candidature"}
        backHref={job ? `/offres/${job.id}` : "/candidatures"}
      />
      <div className="flex flex-col gap-4 px-4 pt-4 pb-4">
        {query.ok === "jobradar" ? (
          <p
            role="status"
            className="rounded-field bg-mint-100 px-4 py-3 font-semibold text-mint-700"
          >
            Candidature envoyée ! Le recruteur la reçoit dans son espace. Tu
            verras ici quand il l’aura vue.
          </p>
        ) : null}
        {app.channel === "jobradar" ? <RecruiterFollowUp app={app} /> : null}
        {app.status !== "prepared" ? (
          <p className="flex items-center gap-2 text-muted">
            Statut : <Chip tone={chip.tone}>{chip.label}</Chip>
          </p>
        ) : null}

        <Card className="flex items-start gap-3 border border-line">
          <FileText
            aria-hidden="true"
            size={28}
            className="mt-0.5 shrink-0 text-blue"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-bold text-navy">CV adapté à l’offre</h2>
              <Chip tone="mint">Prêt</Chip>
            </div>
            <p className="text-muted">{drafts?.highlights.join(" · ")}</p>
            {app.tailoredCv ? (
              <a
                href={`/api/cv/pdf?candidature=${app.id}`}
                className="mt-2 inline-flex min-h-11 items-center gap-2 font-semibold text-blue"
              >
                <Download aria-hidden="true" size={18} />
                Télécharger mon CV adapté (PDF)
              </a>
            ) : null}
          </div>
        </Card>

        {draft ? (
          <Card className="border border-line">
            <div className="flex items-start justify-between gap-2">
              <h2 className="flex items-center gap-2 font-bold text-navy">
                {version === "whatsapp" ? (
                  <MessageCircle aria-hidden="true" size={20} />
                ) : (
                  <Mail aria-hidden="true" size={20} />
                )}
                {draft.title}
              </h2>
              <Chip tone="mint">Prête</Chip>
            </div>
            <p className="mt-3 whitespace-pre-line text-navy">{draft.text}</p>
            <nav
              aria-label="Autres versions"
              className="mt-4 flex flex-wrap gap-2"
            >
              {VERSIONS.filter((v) => v.key !== version).map((v) => (
                <Link
                  key={v.key}
                  href={`?version=${v.key}`}
                  replace
                  scroll={false}
                  className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold text-navy hover:border-navy"
                >
                  {v.label}
                </Link>
              ))}
            </nav>
            <div className="mt-3 flex flex-wrap gap-2">
              <CopyButton text={draft.text} />
              {version === "whatsapp" ? (
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(draft.text)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClasses("accent", "compact")}
                >
                  <MessageCircle aria-hidden="true" size={16} />
                  Ouvrir WhatsApp
                </a>
              ) : null}
            </div>
          </Card>
        ) : null}

        {drafts?.tips.length ? (
          <Card className="border border-line">
            <h2 className="flex items-center gap-2 font-bold text-navy">
              <Lightbulb
                aria-hidden="true"
                size={20}
                className="text-[#9a5b00]"
              />
              Conseils de Radar
            </h2>
            <ol className="mt-3 flex flex-col gap-3">
              {drafts.tips.map((tip, i) => (
                <li key={tip} className="flex gap-3 text-navy">
                  <span className="font-display font-bold text-mint-700">
                    {i + 1}
                  </span>
                  <span>{tip}</span>
                </li>
              ))}
            </ol>
          </Card>
        ) : null}

        <div className="flex max-w-xl flex-col gap-3 pt-2">
          {viaJobRadar ? (
            <ButtonLink
              href={`/candidatures/${app.id}/postuler?lettre=${isLetter ? version : "standard"}`}
              block
            >
              Postuler via JobRadar
            </ButtonLink>
          ) : null}
          {job?.applyUrl && !viaJobRadar ? (
            <a
              href={job.applyUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className={buttonClasses("primary", "md", "w-full")}
            >
              Postuler sur le site de l’offre
              <ExternalLink aria-hidden="true" size={18} />
            </a>
          ) : null}
          {app.status === "prepared" && !viaJobRadar ? (
            <form action={markAppliedAction}>
              <input type="hidden" name="applicationId" value={app.id} />
              <input
                type="hidden"
                name="lettre"
                value={isLetter ? version : "standard"}
              />
              <button
                type="submit"
                className={buttonClasses(
                  job?.applyUrl ? "secondary" : "primary",
                  "md",
                  "w-full",
                )}
              >
                J’ai postulé, suivre la candidature
              </button>
            </form>
          ) : (
            <ButtonLink href="/candidatures" variant="secondary" block>
              Voir mes candidatures
            </ButtonLink>
          )}
          <p className="text-center text-sm text-muted">
            {viaJobRadar
              ? "Tu vérifies ce qui sera partagé avant l’envoi."
              : "Radar ne postule jamais à ta place : c’est toi qui envoies."}
          </p>
        </div>
      </div>
    </>
  );
}
