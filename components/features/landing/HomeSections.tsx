import type { PublicTestimonial } from "@/lib/landing/testimonials";
import Link from "next/link";
import {
  BellRing,
  Check,
  FileText,
  ListChecks,
  Lock,
  MapPin,
  MessageCircle,
  Mic,
  ShieldCheck,
  Signal,
  Smartphone,
  Target,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { buttonClasses } from "@/components/ui/Button";
import {
  BEFORE_AFTER,
  FAQ,
  FEATURES,
  FINAL_CTA,
  HERO,
  PRICING,
  RECRUITERS,
  SLOGAN,
  STEPS,
  TESTIMONIALS,
  TRUST,
} from "@/lib/landing/content";
import { formatFcfa, type PublicPlan } from "@/lib/landing/plans";
import { RadarPreview } from "./RadarPreview";
import { Reveal } from "./Reveal";
import { StartLink } from "./StartLink";

const ICONS: Record<string, LucideIcon> = {
  map: MapPin,
  signal: Signal,
  shield: ShieldCheck,
  lock: Lock,
  file: FileText,
  target: Target,
  message: MessageCircle,
  list: ListChecks,
  mic: Mic,
  alert: TriangleAlert,
  bell: BellRing,
};

function Eyebrow({
  children,
  light,
}: {
  children: ReactNode;
  light?: boolean;
}) {
  return (
    <p
      className={`text-xs font-bold tracking-[0.2em] uppercase ${light ? "text-mint" : "text-mint-700"}`}
    >
      {children}
    </p>
  );
}

function SectionTitle({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2
      id={id}
      className="font-display text-2xl leading-tight font-extrabold tracking-tight text-balance text-navy sm:text-3xl lg:text-4xl"
    >
      {children}
    </h2>
  );
}

function ExampleChip() {
  return (
    <span className="inline-flex min-h-7 items-center rounded-full bg-warn-50 px-3 text-sm font-bold text-[#8a5300]">
      {BEFORE_AFTER.exampleLabel}
    </span>
  );
}

/* 4.3 Hero. The title is the LCP element: no entrance animation on it. */
export function Hero() {
  return (
    <section
      id="accueil"
      aria-labelledby="hero-title"
      className="mx-auto grid max-w-6xl scroll-mt-20 items-center gap-8 px-4 pt-8 pb-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pt-16 lg:pb-20"
    >
      <div className="text-center lg:text-left">
        <Eyebrow>{SLOGAN}</Eyebrow>
        <h1
          id="hero-title"
          className="mt-3 font-display text-[30px] leading-[1.08] font-extrabold tracking-tight text-balance text-navy min-[400px]:text-[32px] sm:text-5xl lg:text-6xl"
        >
          {HERO.titleStart}{" "}
          <span className="block">
            <span className="text-mint-600">{HERO.titleBrand}</span>{" "}
            {HERO.titleEnd}
          </span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base text-navy/80 sm:text-lg lg:mx-0">
          {HERO.text}
        </p>
        <div className="mt-6 flex justify-center lg:justify-start">
          <StartLink
            signedInLabel={HERO.ctaSignedIn}
            className={buttonClasses("accent", "md")}
          >
            {HERO.cta}
          </StartLink>
        </div>
        <p className="mt-3 text-sm text-muted">{HERO.reassurance}</p>
      </div>
      <div className="mx-auto w-full max-w-md lg:max-w-none">
        <RadarPreview />
      </div>
    </section>
  );
}

/* 4.4 Trust strip */
export function TrustStrip() {
  return (
    <section
      aria-label="Pourquoi JobRadar"
      className="border-y border-line bg-white"
    >
      <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-x-3 gap-y-4 px-4 py-6 lg:grid-cols-4">
        {TRUST.map((t) => {
          const Icon = ICONS[t.icon] ?? Check;
          const body = (
            <>
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mint-100 text-mint-700">
                <Icon aria-hidden="true" size={20} />
              </span>
              <span className="text-[15px] leading-snug font-semibold text-navy">
                {t.title}
              </span>
            </>
          );
          return (
            <li key={t.title}>
              {"href" in t ? (
                <Link
                  href={t.href}
                  className="flex min-h-11 items-center gap-3 rounded-xl underline-offset-4 hover:underline"
                >
                  {body}
                </Link>
              ) : (
                <div className="flex min-h-11 items-center gap-3">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* 4.5 How it works */
export function Steps() {
  return (
    <section
      id="comment-ca-marche"
      aria-labelledby="steps-title"
      className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 lg:py-20"
    >
      <SectionTitle id="steps-title">{STEPS.title}</SectionTitle>
      <Reveal as="ol" className="reveal-group mt-6 grid gap-4 lg:grid-cols-3">
        {STEPS.items.map((s, i) => (
          <li
            key={s.title}
            className="reveal-item rounded-card border border-line bg-white p-5"
            style={{ ["--reveal-delay" as string]: `${i * 40}ms` }}
          >
            <span className="grid size-10 place-items-center rounded-full bg-navy font-display text-lg font-extrabold text-mint">
              {i + 1}
            </span>
            <h3 className="mt-3 font-display text-lg font-bold text-navy">
              {s.title}
            </h3>
            <p className="mt-1 text-base text-muted">{s.text}</p>
          </li>
        ))}
      </Reveal>
    </section>
  );
}

/* 4.6 Features */
export function Features() {
  return (
    <section
      id="fonctionnalites"
      aria-labelledby="features-title"
      className="scroll-mt-20 bg-white py-12 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-4">
        <SectionTitle id="features-title">{FEATURES.title}</SectionTitle>
        <Reveal
          as="ul"
          className="reveal-group mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {FEATURES.items.map((f, i) => {
            const Icon = ICONS[f.icon] ?? Check;
            return (
              <li
                key={f.title}
                className="reveal-item"
                style={{ ["--reveal-delay" as string]: `${i * 40}ms` }}
              >
                <Link
                  href="/inscription"
                  className="flex h-full min-h-11 gap-4 rounded-card border border-line bg-bg p-5 transition-[transform,box-shadow] duration-150 ease-soft hover:shadow-sm active:scale-[0.99]"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue">
                    <Icon aria-hidden="true" size={22} />
                  </span>
                  <span>
                    <span className="block font-display text-lg font-bold text-navy">
                      {f.title}
                    </span>
                    <span className="mt-1 block text-base text-muted">
                      {f.text}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}

function MiniScore({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span
        role="img"
        aria-label={`Score ${value} sur 100`}
        className="grid size-14 place-items-center rounded-full"
        style={{
          background: `conic-gradient(var(--color-mint) ${value * 3.6}deg, var(--color-line) 0)`,
        }}
      >
        <span className="grid size-11 place-items-center rounded-full bg-white font-display text-lg font-black text-navy">
          {value}
        </span>
      </span>
      <span className="font-bold text-navy">{label}</span>
    </div>
  );
}

/* 4.7 Before / after (fictional example, labelled as such) */
export function BeforeAfter() {
  return (
    <section
      aria-labelledby="before-after-title"
      className="mx-auto max-w-6xl px-4 py-12 lg:py-20"
    >
      <div className="flex flex-wrap items-center gap-3">
        <SectionTitle id="before-after-title">
          {BEFORE_AFTER.title}
        </SectionTitle>
        <ExampleChip />
      </div>
      <p className="mt-2 text-base text-muted">{BEFORE_AFTER.intro}</p>
      <Reveal className="reveal-group mt-6 grid gap-4 lg:grid-cols-2">
        <div className="reveal-item rounded-card border border-line bg-white p-5">
          <MiniScore
            value={BEFORE_AFTER.before.score}
            label={BEFORE_AFTER.before.label}
          />
          <ul className="mt-4 flex flex-col gap-2 text-base text-navy/80">
            {BEFORE_AFTER.before.lines.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
        <div
          className="reveal-item rounded-card border-2 border-mint bg-white p-5"
          style={{ ["--reveal-delay" as string]: "40ms" }}
        >
          <MiniScore
            value={BEFORE_AFTER.after.score}
            label={BEFORE_AFTER.after.label}
          />
          <ul className="mt-4 flex flex-col gap-2 text-base text-navy">
            {BEFORE_AFTER.after.lines.map((l) => (
              <li key={l.text}>
                {l.added ? (
                  <mark className="rounded bg-mint-100 px-1 text-navy">
                    {l.text}
                  </mark>
                ) : (
                  l.text
                )}
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
      <p className="mt-3 text-sm text-muted">{BEFORE_AFTER.note}</p>
    </section>
  );
}

function planPeriod(p: PublicPlan) {
  if (!p.durationDays) return "pour toujours";
  if (p.durationDays === 7) return "pour 7 jours";
  if (p.durationDays === 30) return "pour 30 jours";
  return `pour ${p.durationDays} jours`;
}

/* 4.9 Pricing, read from `plans` (any number of plans). */
export function Pricing({ plans }: { plans: PublicPlan[] }) {
  return (
    <section
      id="tarifs"
      aria-labelledby="pricing-title"
      className="scroll-mt-20 bg-white py-12 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-4">
        <SectionTitle id="pricing-title">{PRICING.title}</SectionTitle>
        <p className="mt-2 text-base text-muted">{PRICING.text}</p>
        {plans.length === 0 ? (
          <p className="mt-6 rounded-card border border-line bg-bg p-5 text-base text-navy">
            {PRICING.unavailable}
          </p>
        ) : (
          <ul
            className={`mt-6 grid gap-4 ${plans.length >= 3 ? "lg:grid-cols-3" : "lg:grid-cols-2"}`}
          >
            {plans.map((p) => {
              const free = p.amountFcfa === 0;
              return (
                <li
                  key={p.code}
                  className={`relative flex flex-col rounded-card border p-5 ${p.highlight ? "border-2 border-navy" : "border-line"} bg-white`}
                >
                  {p.highlight ? (
                    <span className="absolute -top-3 left-5 inline-flex min-h-6 items-center rounded-full bg-navy px-3 text-sm font-bold text-white">
                      {PRICING.highlight}
                    </span>
                  ) : null}
                  <h3 className="font-display text-lg font-bold text-navy">
                    {p.name}
                  </h3>
                  <p className="mt-2">
                    <span className="font-display text-3xl font-black text-navy">
                      {free ? "0 FCFA" : formatFcfa(p.amountFcfa)}
                    </span>{" "}
                    <span className="text-base text-muted">
                      {planPeriod(p)}
                    </span>
                  </p>
                  {p.tagline ? (
                    <p className="mt-1 text-base text-muted">{p.tagline}</p>
                  ) : null}
                  {p.features.length ? (
                    <ul className="mt-4 flex flex-col gap-2">
                      {p.features.slice(0, 5).map((f) => (
                        <li
                          key={f.label}
                          className="flex gap-2 text-base text-navy"
                        >
                          <Check
                            aria-hidden="true"
                            size={20}
                            className="mt-0.5 shrink-0 text-mint-600"
                          />
                          <span>
                            {f.label} : <strong>{f.value}</strong>
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <div className="mt-auto pt-5">
                    <StartLink
                      href={
                        free
                          ? "/inscription"
                          : `/inscription?next=${encodeURIComponent(`/profil/abonnement?plan=${p.code}`)}`
                      }
                      className={buttonClasses(
                        p.highlight ? "primary" : "secondary",
                        "md",
                        "w-full",
                      )}
                    >
                      {free ? PRICING.free : PRICING.pass}
                    </StartLink>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <ul
          aria-label="Moyens de paiement"
          className="mt-5 flex flex-wrap gap-2"
        >
          {PRICING.operators.map((o) => (
            <li
              key={o}
              className="inline-flex min-h-8 items-center rounded-full border border-line bg-bg px-3 text-sm font-semibold text-navy"
            >
              {o}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* 4.10 Testimonials: real ones (published with consent in the back-office) when there
   are any; otherwise examples, outside production only and labelled "Exemple". */
export function Testimonials({
  real,
  showExamples,
}: {
  real: PublicTestimonial[];
  showExamples: boolean;
}) {
  if (!real.length && !showExamples) return null;
  const items = real.length
    ? real.map((t) => ({
        key: t.id,
        quote: t.quote,
        who: t.fullName,
        detail: [t.roleLabel, t.city].filter(Boolean).join(" · "),
      }))
    : TESTIMONIALS.examples.map((t) => ({
        key: t.initials,
        quote: t.quote,
        who: t.initials,
        detail: `${t.job} · ${t.city}`,
      }));
  return (
    <section
      aria-labelledby="testimonials-title"
      className="mx-auto max-w-6xl px-4 py-12 lg:py-20"
    >
      <div className="flex flex-wrap items-center gap-3">
        <SectionTitle id="testimonials-title">
          {TESTIMONIALS.title}
        </SectionTitle>
        {real.length ? null : <ExampleChip />}
      </div>
      <ul className="mt-6 grid gap-4 lg:grid-cols-3">
        {items.map((t) => (
          <li
            key={t.key}
            className="rounded-card border border-line bg-white p-5"
          >
            <blockquote className="text-base text-navy">
              « {t.quote} »
            </blockquote>
            <p className="mt-3 text-sm text-muted">
              <strong className="text-navy">{t.who}</strong>
              {t.detail ? ` · ${t.detail}` : ""}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* 4.11 Recruiters */
export function RecruitersCta() {
  return (
    <section
      id="recruteurs"
      aria-labelledby="recruiters-title"
      className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 lg:py-16"
    >
      <div className="flex flex-col gap-5 rounded-card bg-navy p-6 text-white lg:flex-row lg:items-center lg:justify-between lg:p-10">
        <div>
          <h2
            id="recruiters-title"
            className="font-display text-2xl font-extrabold text-balance sm:text-3xl"
          >
            {RECRUITERS.title}
          </h2>
          <p className="mt-2 text-base text-white/80">{RECRUITERS.text}</p>
        </div>
        <Link
          href="/recruteurs"
          className={buttonClasses("accent", "md", "shrink-0")}
        >
          {RECRUITERS.cta}
        </Link>
      </div>
    </section>
  );
}

/* 4.12 FAQ: native accordion, first question open, FAQPage structured data. */
export function Faq() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.items.map((i) => ({
      "@type": "Question",
      name: i.q,
      acceptedAnswer: { "@type": "Answer", text: i.a },
    })),
  };
  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
      className="scroll-mt-20 bg-white py-12 lg:py-20"
    >
      <div className="mx-auto max-w-3xl px-4">
        <SectionTitle id="faq-title">{FAQ.title}</SectionTitle>
        <div className="mt-6 flex flex-col gap-3">
          {FAQ.items.map((item, i) => (
            <details
              key={item.q}
              open={i === 0}
              className="group rounded-card border border-line bg-bg px-5 open:bg-white"
            >
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-3 font-display text-base font-bold text-navy [&::-webkit-details-marker]:hidden">
                {item.q}
                <span
                  aria-hidden="true"
                  className="text-xl text-mint-700 transition-transform duration-200 group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="pb-4 text-base text-navy/80">{item.a}</p>
            </details>
          ))}
        </div>
        <Link
          href="/aide"
          className="mt-5 inline-flex min-h-11 items-center font-semibold text-blue underline underline-offset-4"
        >
          {FAQ.more}
        </Link>
      </div>
      <script
        type="application/ld+json"
        // Static text from lib/landing/content.ts (never external content), "<" escaped.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
    </section>
  );
}

/* 4.13 Final call to action */
export function FinalCta() {
  return (
    <section aria-labelledby="final-title" className="bg-navy text-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-14 text-center lg:py-20">
        <Eyebrow light>{SLOGAN}</Eyebrow>
        <h2
          id="final-title"
          className="font-display text-3xl font-extrabold text-balance sm:text-4xl"
        >
          {FINAL_CTA.title}
        </h2>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <StartLink
            signedInLabel={HERO.ctaSignedIn}
            className={buttonClasses("accent", "md")}
          >
            {FINAL_CTA.cta}
          </StartLink>
          <Link
            href="/installer"
            className="hide-in-app inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-white/70 px-6 font-bold text-white hover:bg-white/10"
          >
            <Smartphone aria-hidden="true" size={20} />
            {FINAL_CTA.install}
          </Link>
        </div>
      </div>
    </section>
  );
}
