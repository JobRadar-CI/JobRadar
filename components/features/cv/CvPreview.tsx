import type { ReactNode } from "react";
import { formatPeriod, formatPhone } from "@/lib/cv/pdf/format";
import { getTemplate, templateOrder } from "@/lib/cv/templates/manifest";
import type { CvChange } from "@/lib/cv/rewrite";
import type { CvProfile } from "@/lib/cv/schema";
import { cn } from "@/lib/ui/cn";

type CvSection =
  | "profil"
  | "experience"
  | "formation"
  | "competences"
  | "langues"
  | "certifications";
const SHOWN: readonly string[] = [
  "profil",
  "experience",
  "formation",
  "competences",
  "langues",
  "certifications",
];

const SECTION_OF: Record<string, CvSection> = {
  summary: "profil",
  headline: "profil",
  bullet: "experience",
  exp: "experience",
  edu: "formation",
  skill: "competences",
  lang: "langues",
};

const sectionOf = (key: string) => SECTION_OF[key.split(":")[0]!];

/** Screen look by family of templates (the exact look is in the CV builder). */
const LOOK: Record<
  "clair" | "moderne" | "compact" | "premier",
  {
    header: string;
    headline: string;
    contact: string;
    title: string;
    text: string;
  }
> = {
  clair: {
    header: "border-b border-line",
    headline: "text-navy",
    contact: "text-muted",
    title: "text-blue",
    text: "text-[15px]",
  },
  moderne: {
    header: "bg-navy text-white",
    headline: "text-mint",
    contact: "text-white/80",
    title: "border-l-[3px] border-mint pl-2 text-mint-700",
    text: "text-[15px]",
  },
  compact: {
    header: "border-b border-navy",
    headline: "text-navy",
    contact: "text-muted",
    title: "border-b border-line pb-0.5 text-navy",
    text: "text-[13px] leading-snug",
  },
  premier: {
    header: "border-b-2 border-mint",
    headline: "text-mint-700",
    contact: "text-muted",
    title: "text-mint-700",
    text: "text-[15px]",
  },
};

/**
 * On-screen preview of the CV (maquette 6). What Radar added is highlighted in mint and
 * each touched section carries a "✦ …" badge; badges appear one by one (the global
 * reduced-motion rule turns this off). Without changes it is a plain read-only view.
 */
export function CvPreview({
  profile,
  changes,
  template,
  label = "Aperçu de ton CV refait",
}: {
  profile: CvProfile;
  changes: CvChange[];
  template: string;
  label?: string;
}) {
  const def = getTemplate(template);
  const look =
    LOOK[
      def.slug === "premier-emploi"
        ? "premier"
        : def.design.summaryBox
          ? "compact"
          : def.design.header === "band"
            ? "moderne"
            : "clair"
    ];
  const sectionOrder = templateOrder(def).filter((s): s is CvSection =>
    SHOWN.includes(s),
  );
  const added = new Set(changes.map((c) => c.key));
  const badges = new Map<CvSection, string[]>();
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
  for (const section of sectionOrder)
    for (const name of badges.get(section) ?? [])
      badgeDelays.set(`${section}/${name}`, order++);

  const mark = (key: string, text: ReactNode) =>
    added.has(key) ? (
      <mark className="rounded-[4px] bg-mint-100 px-0.5 text-navy [box-decoration-break:clone]">
        {text}
      </mark>
    ) : (
      text
    );

  const { identity } = profile;
  const contact = [
    identity.city,
    identity.phone && formatPhone(identity.phone),
    identity.email,
  ].filter(Boolean);

  const heading = (section: CvSection, title: string) => (
    <div className="mt-4 mb-1.5 flex flex-wrap items-center justify-between gap-2">
      <h4
        className={cn("text-xs font-bold tracking-wider uppercase", look.title)}
      >
        {title}
      </h4>
      <span className="flex flex-wrap justify-end gap-1.5">
        {(badges.get(section) ?? []).map((name) => (
          <span
            key={name}
            className="animate-rise rounded-full bg-navy px-2.5 py-1 text-xs font-bold text-white"
            style={{
              animationDelay: `${300 + 350 * (badgeDelays.get(`${section}/${name}`) ?? 0)}ms`,
            }}
          >
            ✦ {name}
          </span>
        ))}
      </span>
    </div>
  );

  const sections: Record<CvSection, ReactNode> = {
    profil: profile.summary ? (
      <section key="profil">
        {heading("profil", "Profil")}
        <p>{mark("summary", profile.summary)}</p>
      </section>
    ) : null,
    experience: profile.experiences.length ? (
      <section key="experience">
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
    ) : null,
    formation: profile.education.length ? (
      <section key="formation">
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
    ) : null,
    competences: profile.skills.length ? (
      <section key="competences">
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
    ) : null,
    langues: profile.languages.length ? (
      <section key="langues">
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
    ) : null,
    certifications: profile.certifications.length ? (
      <section key="certifications">
        {heading("certifications", "Certifications")}
        <p>{profile.certifications.join(" · ")}</p>
      </section>
    ) : null,
  };

  return (
    <article
      aria-label={label}
      className={cn(
        "theme-light",
        "overflow-hidden rounded-[18px] border border-line bg-white leading-relaxed text-navy",
        look.text,
      )}
    >
      <header className={cn("px-4 pt-4 pb-3", look.header)}>
        <h3 className="font-display text-xl font-bold">
          {identity.fullName ?? "Ton nom"}
        </h3>
        {profile.headline ? (
          <p className={cn("font-semibold", look.headline)}>
            {mark("headline", profile.headline)}
          </p>
        ) : null}
        {contact.length ? (
          <p className={cn("text-sm", look.contact)}>{contact.join(" · ")}</p>
        ) : null}
      </header>
      <div className="px-4 pb-4">
        {sectionOrder.map((key) => sections[key])}
      </div>
    </article>
  );
}
