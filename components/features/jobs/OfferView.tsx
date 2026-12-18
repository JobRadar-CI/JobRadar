import {
  Check,
  Clock,
  EyeOff,
  ExternalLink,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
  Maximize2,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { PaywallSheet } from "@/components/features/billing/PaywallSheet";
import { CompanyBadge } from "@/components/features/jobs/CompanyBadge";
import { SaveButton } from "@/components/features/jobs/SaveButton";
import { ShareButton } from "@/components/features/jobs/ShareButton";
import { ButtonLink } from "@/components/ui/Button";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { prepareApplicationAction } from "@/lib/applications/actions";
import {
  deleteExternalOffer,
  setExternalHidden,
} from "@/lib/jobs/external/actions";
import { applicationIdForJob } from "@/lib/applications/queries";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { RadarMark } from "@/components/ui/Logo";
import { WORK_MODES } from "@/lib/recruiters/jobs-schema";
import { findVerifiedCompany, recordJobView } from "@/lib/recruiters/queries";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { hasSalary, publishedLabel, salaryLabel } from "@/lib/jobs/display";
import type { OfferDetail } from "@/lib/matching/queries";
import { verdictFor } from "@/lib/matching/score";

const PREVIEW_CHARS = 280;

/** Short, factual advice from the offer's own data (no AI call). */
function radarTip(job: OfferDetail): string {
  if (job.isSuspicious) {
    return "Ne paie jamais pour postuler et ne donne pas tes papiers avant d’avoir rencontré l’entreprise dans ses locaux.";
  }
  const hours = job.publishedAt
    ? (Date.now() - Date.parse(job.publishedAt)) / 3_600_000
    : null;
  if (job.earlyApplicant && !job.isExternal)
    return "Offre récente et encore peu de candidats sur JobRadar : postule maintenant pour être parmi les premiers.";
  // An external offer's date is the day the user added it, not its publication.
  if (!job.isExternal && hours !== null && hours < 48)
    return "Offre toute récente : les premiers candidats sont les plus lus. Postule vite.";
  if (
    job.expiresAt &&
    Date.parse(job.expiresAt) - Date.now() < 5 * 86_400_000
  ) {
    return "Cette offre expire bientôt : ne la laisse pas filer.";
  }
  const missing = job.reasons.find((r) => !r.ok);
  if (missing)
    return `Point à préparer : ${missing.text.charAt(0).toLowerCase()}${missing.text.slice(1)}.`;
  return "Adapte ton CV à cette offre : mets en avant les compétences demandées.";
}

/**
 * One offer in full (maquette 9). Rendered as a page on phones and, on computers, as
 * the right-hand panel of /offres next to the list (M12).
 */
export async function OfferView({
  job,
  variant,
  closeHref = "/offres",
  error,
  ajoutee,
  limite,
}: {
  job: OfferDetail;
  variant: "page" | "panel";
  closeHref?: string;
  error?: string;
  ajoutee?: string;
  limite?: string;
}) {
  const [applicationId, verified] = await Promise.all([
    applicationIdForJob(job.id),
    job.isExternal || job.isSuspicious
      ? Promise.resolve(null)
      : findVerifiedCompany(job.company, job.companyId),
  ]);
  const panel = variant === "panel";
  const TitleTag = panel ? "h2" : "h1";
  const SectionTag = panel ? "h3" : "h2";

  const where = [
    job.company ?? "Recruteur non identifié",
    job.city
      ?.split("·")
      .reverse()
      .map((s) => s.trim())
      .join(", "),
  ]
    .filter(Boolean)
    .join(" · ");
  // M5: one more view for the company (ignored for its own members).
  if (job.companyId && job.status === "published") await recordJobView(job.id);
  const description = job.description ?? "";
  const long = description.length > PREVIEW_CHARS;
  const published = publishedLabel(job.publishedAt);

  return (
    <>
      {limite === "lettres" ? (
        <PaywallSheet context="lettres" depuis={`/offres/${job.id}`} />
      ) : null}
      {panel ? (
        <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2">
          <div className="flex items-center gap-1">
            <Link
              href={closeHref}
              scroll={false}
              className="inline-flex size-11 items-center justify-center rounded-full text-navy hover:bg-bg"
              aria-label="Fermer le détail de l’offre"
            >
              <X aria-hidden="true" size={22} />
            </Link>
            <Link
              href={`/offres/${job.id}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-navy hover:bg-bg"
            >
              <Maximize2 aria-hidden="true" size={16} />
              Ouvrir en grand
            </Link>
          </div>
          <div className="flex items-center gap-1">
            <SaveButton jobId={job.id} saved={job.saved} />
            <ShareButton title={job.title} />
          </div>
        </div>
      ) : (
        <ScreenHeader
          title=""
          backHref={job.isExternal ? "/offres/externes" : "/offres"}
          actions={
            <>
              <SaveButton jobId={job.id} saved={job.saved} />
              <ShareButton title={job.title} />
            </>
          }
        />
      )}
      <article className="flex flex-col gap-4 px-4 pt-4 pb-4">
        {ajoutee === "1" ? (
          <p role="status" className="rounded-card bg-mint-100 p-3 text-navy">
            <strong>Offre enregistrée.</strong> Voici ton score pour ce poste.
          </p>
        ) : null}
        <header className="flex items-start gap-3">
          <CompanyBadge company={job.company} size={56} />
          <div className="min-w-0">
            <TitleTag className="font-display text-2xl leading-tight font-extrabold text-navy">
              {job.title}
            </TitleTag>
            <p className="text-muted">{where}</p>
          </div>
        </header>

        <div className="flex flex-wrap gap-2">
          {job.earlyApplicant && !job.isExternal ? (
            <Chip tone="mint">
              <Zap aria-hidden="true" size={14} />
              Candidat précoce
            </Chip>
          ) : null}
          {job.contractType ? <Chip>{job.contractType}</Chip> : null}
          {job.workMode && job.workMode !== "on_site" ? (
            <Chip>{WORK_MODES[job.workMode as keyof typeof WORK_MODES]}</Chip>
          ) : null}
          {hasSalary(job.salaryMin, job.salaryMax) ? (
            <Chip>{salaryLabel(job.salaryMin, job.salaryMax)}</Chip>
          ) : null}
          {job.isExternal ? (
            <Chip tone="dark">
              <Lock aria-hidden="true" size={14} />
              Offre externe · visible par toi seul
            </Chip>
          ) : published ? (
            <Chip>
              <Clock aria-hidden="true" size={14} />
              Publiée {published}
            </Chip>
          ) : null}
          {verified ? (
            <Link
              href={`/entreprises/${verified.slug}`}
              className="inline-flex min-h-7 items-center gap-1 rounded-full bg-mint-100 px-3 text-sm font-semibold whitespace-nowrap text-mint-700 underline-offset-2 hover:underline"
            >
              <ShieldCheck aria-hidden="true" size={14} />
              Entreprise vérifiée
            </Link>
          ) : !job.isSuspicious &&
            !job.isExternal &&
            job.trustScore >= 80 &&
            job.company ? (
            <Chip tone="blue">
              <ShieldCheck aria-hidden="true" size={14} />
              Entreprise identifiée
            </Chip>
          ) : null}
        </div>

        {job.isSuspicious ? (
          <section
            role="alert"
            className="rounded-card border border-danger/40 bg-danger-50 p-4 text-[#7a1a1e]"
          >
            <SectionTag className="flex items-center gap-2 font-bold">
              <ShieldAlert aria-hidden="true" size={20} />
              Offre suspecte : prudence
            </SectionTag>
            <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
              {job.scamSignals.map((signal) => (
                <li key={signal}>{signal}</li>
              ))}
            </ul>
          </section>
        ) : job.score !== null ? (
          <Card className="border border-line">
            <div className="flex items-center gap-4">
              <ScoreRing score={job.score} size={72} />
              <div>
                <SectionTag className="font-display text-lg leading-snug font-bold text-navy">
                  {verdictFor(job.score)}
                </SectionTag>
                <p className="text-sm text-muted">
                  Calculée à partir de ton CV et de tes préférences
                </p>
              </div>
            </div>
            {job.reasons.length ? (
              <ul className="mt-4 flex flex-col gap-2 border-t border-dashed border-line pt-4">
                {job.reasons.map((reason) => (
                  <li
                    key={reason.text}
                    className="flex items-start gap-2 text-navy"
                  >
                    {reason.ok ? (
                      <Check
                        aria-label="Atout"
                        size={20}
                        className="mt-0.5 shrink-0 text-mint-700"
                      />
                    ) : (
                      <span
                        aria-label="À noter"
                        className="w-5 shrink-0 text-center font-bold text-[#9a5b00]"
                      >
                        !
                      </span>
                    )}
                    <span>{reason.text}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </Card>
        ) : (
          <Card tone="tip">
            <p className="text-navy">
              Dépose ton CV pour voir ton score sur cette offre.{" "}
              <a
                href="/onboarding/cv"
                className="font-semibold text-blue underline"
              >
                Commencer
              </a>
            </p>
          </Card>
        )}

        {description ? (
          <Card className="border border-line">
            <SectionTag className="mb-2 font-bold text-navy">
              Le poste
            </SectionTag>
            {long ? (
              <details className="group">
                <summary className="cursor-pointer list-none text-muted [&::-webkit-details-marker]:hidden">
                  <p className="whitespace-pre-line group-open:hidden">
                    {description.slice(0, PREVIEW_CHARS).trimEnd()}…
                  </p>
                  <span className="mt-2 inline-flex min-h-11 items-center font-semibold text-blue group-open:hidden">
                    Lire toute l’offre
                  </span>
                </summary>
                <p className="whitespace-pre-line text-muted">{description}</p>
              </details>
            ) : (
              <p className="whitespace-pre-line text-muted">{description}</p>
            )}
            {job.skills.length ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {job.skills.map((skill) => (
                  <Chip key={skill} tone="mint">
                    {skill}
                  </Chip>
                ))}
              </div>
            ) : null}
          </Card>
        ) : null}

        {job.missions ? (
          <Card className="border border-line">
            <SectionTag className="mb-2 font-bold text-navy">
              Missions
            </SectionTag>
            <p className="whitespace-pre-line text-muted">{job.missions}</p>
          </Card>
        ) : null}
        {job.requirements ? (
          <Card className="border border-line">
            <SectionTag className="mb-2 font-bold text-navy">
              Profil recherché
            </SectionTag>
            <p className="whitespace-pre-line text-muted">{job.requirements}</p>
          </Card>
        ) : null}
        {job.applyMode === "email" && job.applyEmail ? (
          <Card className="border border-line">
            <SectionTag className="mb-1 font-bold text-navy">
              Comment postuler
            </SectionTag>
            <p className="text-navy">
              Par e-mail à{" "}
              <a
                href={`mailto:${job.applyEmail}`}
                className="font-semibold break-all text-blue underline"
              >
                {job.applyEmail}
              </a>
              . Prépare d’abord ton CV adapté et ta lettre ci-dessous.
            </p>
          </Card>
        ) : null}

        {job.isExternal && job.contact ? (
          <Card className="border border-line">
            <SectionTag className="mb-1 font-bold text-navy">
              Contact indiqué dans l’annonce
            </SectionTag>
            <p className="break-words text-navy">{job.contact}</p>
            <p className="mt-2 text-sm text-muted">
              Méfie-toi si on te demande de l’argent pour postuler.
            </p>
          </Card>
        ) : null}
        {job.isExternal && job.expiresAt ? (
          <p className="text-sm text-muted">
            Date limite ou fin de suivi :{" "}
            {new Date(job.expiresAt).toLocaleDateString("fr-FR", {
              day: "numeric",
              month: "long",
              year: "numeric",
              timeZone: "Africa/Abidjan",
            })}
          </p>
        ) : null}

        <Card tone="tip" className="flex items-start gap-3">
          <RadarMark size={36} className="shrink-0" />
          <p className="text-navy">
            <strong>Conseil de Radar :</strong> {radarTip(job)}
          </p>
        </Card>
      </article>

      <div className="px-4">
        <div className="flex max-w-xl gap-3">
          {job.isSuspicious ? (
            <ButtonLink href="/offres" variant="secondary" block>
              Retour aux offres
            </ButtonLink>
          ) : (
            <>
              <SaveButton
                jobId={job.id}
                saved={job.saved}
                variant="later"
                className="shrink-0"
              />
              {applicationId ? (
                <ButtonLink
                  href={`/candidatures/${applicationId}/preparer`}
                  className="flex-1"
                >
                  Voir ma candidature
                </ButtonLink>
              ) : (
                <form action={prepareApplicationAction} className="flex flex-1">
                  <input type="hidden" name="jobId" value={job.id} />
                  <SubmitButton
                    pendingLabel="Radar prépare…"
                    className="flex-1"
                  >
                    Préparer ma candidature
                  </SubmitButton>
                </form>
              )}
            </>
          )}
        </div>
        {!job.isSuspicious && job.applyUrl ? (
          <a
            href={job.applyUrl}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="mt-2 inline-flex min-h-11 items-center gap-2 font-semibold text-blue"
          >
            Voir l’annonce d’origine
            <ExternalLink aria-hidden="true" size={16} />
          </a>
        ) : null}
        {job.isExternal ? (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
            <form action={setExternalHidden}>
              <input type="hidden" name="id" value={job.id} />
              <input type="hidden" name="hide" value={job.hidden ? "0" : "1"} />
              <SubmitButton pendingLabel="…" variant="secondary">
                <EyeOff aria-hidden="true" size={18} />
                {job.hidden ? "Réafficher" : "Masquer"}
              </SubmitButton>
            </form>
            <form action={deleteExternalOffer}>
              <input type="hidden" name="id" value={job.id} />
              <SubmitButton pendingLabel="Suppression…" variant="ghost">
                <Trash2 aria-hidden="true" size={18} />
                Supprimer
              </SubmitButton>
            </form>
          </div>
        ) : null}
        {error === "error" ? (
          <p role="alert" className="mt-2 text-danger">
            La préparation n’a pas marché. Réessaie dans un instant.
          </p>
        ) : error === "trop" ? (
          <p role="alert" className="mt-2 text-danger">
            Beaucoup de candidatures préparées en peu de temps. Réessaie dans un
            moment.
          </p>
        ) : null}
      </div>
    </>
  );
}
