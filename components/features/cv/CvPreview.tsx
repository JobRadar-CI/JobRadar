import type { ReactNode } from "react";
import {
  formatPeriod,
  formatPhone,
  type CvTemplate,
} from "@/lib/cv/pdf/format";
import type { CvChange } from "@/lib/cv/rewrite";
import type { CvProfile } from "@/lib/cv/schema";
import { cn } from "@/lib/ui/cn";

type Section =
  "profil" | "experience" | "formation" | "competences" | "langues";

const SECTION_OF: Record<string, Section> = {
  summary: "profil",
  headline: "profil",
  bullet: "experience",
  exp: "experience",
  edu: "formation",
  skill: "competences",
  lang: "langues",
};

const sectionOf = (key: string) => SECTION_OF[key.split(":")[0]!];

/**
 * On-screen preview of the improved CV (maquette 6). What Radar added is highlighted
 * in mint and each touched section carries a "✦ …" badge; badges appear one by one
 * (the global reduced-motion rule turns this off).
 */
export function CvPreview({
  profile,
  changes,
  template,
}: {
  profile: CvProfile;
  changes: CvChange[];
  template: CvTemplate;
}) {
  const added = new Set(changes.map((c) => c.key));
  const badges = new Map<Section, string[]>();
  for (const change of changes) {
    const section = sectionOf(change.key);
    if (!section) continue;
    const labels = badges.get(section) ?? [];
    if (!labels.includes(change.label)) labels.push(change.label);
    badges.set(section, labels);
  }
  let order = 0;
  const badgeDelays = new Map<string, number>();
  // Badges appear top to bottom, in the order of the CV sections.
  for (const section of new Set(Object.values(SECTION_OF)))
    for (const label of badges.get(section) ?? [])
      badgeDelays.set(`${section}/${label}`, order++);

  const mark = (key: string, text: ReactNode) =>
    added.has(key) ? (
      <mark className="rounded-[4px] bg-mint-100 px-0.5 text-navy [box-decoration-break:clone]">
        {text}
      </mark>
    ) : (
      text
    );

  const modern = template === "moderne";
  const { identity } = profile;
  const contact = [
    identity.city,
    identity.phone && formatPhone(identity.phone),
    identity.email,
  ].filter(Boolean);

  const heading = (section: Section, title: string) => (
    <div className="mt-4 mb-1.5 flex flex-wrap items-center justify-between gap-2">
      <h4
        className={cn(
          "text-xs font-bold tracking-wider uppercase",
          modern
            ? "border-l-[3px] border-mint pl-2 text-mint-700"
            : "text-blue",
        )}
      >
        {title}
      </h4>
      <span className="flex flex-wrap justify-end gap-1.5">
        {(badges.get(section) ?? []).map((label) => (
          <span
            key={label}
            className="animate-rise rounded-full bg-navy px-2.5 py-1 text-xs font-bold text-white"
            style={{
              animationDelay: `${300 + 350 * (badgeDelays.get(`${section}/${label}`) ?? 0)}ms`,
            }}
          >
            ✦ {label}
          </span>
        ))}
      </span>
    </div>
  );

  return (
    <article
      aria-label="Aperçu de ton CV refait"
      className="overflow-hidden rounded-[18px] border border-line bg-white text-[15px] leading-relaxed text-navy"
    >
      <header
        className={cn(
          "px-4 pt-4 pb-3",
          modern ? "bg-navy text-white" : "border-b border-line",
        )}
      >
        <h3 className="font-display text-xl font-bold">
          {identity.fullName ?? "Ton nom"}
        </h3>
        {profile.headline ? (
          <p
            className={cn("font-semibold", modern ? "text-mint" : "text-navy")}
          >
            {mark("headline", profile.headline)}
          </p>
        ) : null}
        {contact.length ? (
          <p className={cn("text-sm", modern ? "text-white/80" : "text-muted")}>
            {contact.join(" · ")}
          </p>
        ) : null}
      </header>

      <div className="px-4 pb-4">
        {profile.summary ? (
          <section>
            {heading("profil", "Profil")}
            <p>{mark("summary", profile.summary)}</p>
          </section>
        ) : null}

        {profile.experiences.length ? (
          <section>
            {heading("experience", "Expérience")}
            <ul className="flex flex-col gap-2.5">
              {profile.experiences.map((job, i) => (
                <li key={`${job.title}-${i}`}>
                  <p>
                    <strong>{mark(`exp:${job.title}`, job.title)}</strong>
                    {job.company ? ` · ${job.company}` : ""}
                    {job.city ? `, ${job.city}` : ""}
                  </p>
                  {job.start ? (
                    <p className="text-sm text-muted">{formatPeriod(job)}</p>
                  ) : null}
                  {job.bullets.length ? (
                    <ul className="mt-0.5 flex flex-col gap-0.5">
                      {job.bullets.map((bullet) => (
                        <li key={bullet} className="flex gap-2">
                          <span aria-hidden="true">•</span>
                          <span>{mark(`bullet:${bullet}`, bullet)}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {profile.education.length ? (
          <section>
            {heading("formation", "Formation")}
            <ul className="flex flex-col gap-1">
              {profile.education.map((edu, i) => (
                <li key={`${edu.degree}-${i}`}>
                  {mark(`edu:${edu.degree}`, edu.degree)}
                  {edu.school ? ` · ${edu.school}` : ""}
                  {edu.year ? ` · ${edu.year}` : ""}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {profile.skills.length ? (
          <section>
            {heading("competences", "Compétences")}
            <p>
              {profile.skills.map((skill, i) => (
                <span key={skill}>
                  {i > 0 ? " · " : ""}
                  {mark(`skill:${skill}`, skill)}
                </span>
              ))}
            </p>
          </section>
        ) : null}

        {profile.languages.length ? (
          <section>
            {heading("langues", "Langues")}
            <p>
              {profile.languages.map((language, i) => (
                <span key={language}>
                  {i > 0 ? " · " : ""}
                  {mark(`lang:${language}`, language)}
                </span>
              ))}
            </p>
          </section>
        ) : null}

        {profile.certifications.length ? (
          <section>
            <h4 className="mt-4 mb-1.5 text-xs font-bold tracking-wider text-blue uppercase">
              Certifications
            </h4>
            <p>{profile.certifications.join(" · ")}</p>
          </section>
        ) : null}
      </div>
    </article>
  );
}
