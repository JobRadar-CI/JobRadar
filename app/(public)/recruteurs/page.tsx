import type { Metadata } from "next";
import { RecruiterDemoButton } from "@/components/features/demo/RecruiterDemoButton";
import { BadgeCheck, FileCheck2, ListOrdered, ShieldCheck } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Espace recruteurs",
  description:
    "Recrutez les bons profils en Côte d’Ivoire : candidats avec CV refait et score, tri automatique, offres vérifiées.",
};

const BENEFITS = [
  {
    icon: FileCheck2,
    title: "Des candidats déjà préparés",
    text: "Chaque candidat arrive avec un CV refait, clair et complet, et un score de correspondance avec ton offre.",
  },
  {
    icon: ListOrdered,
    title: "Le tri est fait pour toi",
    text: "Les candidatures sont classées automatiquement : tu commences par les profils qui collent le mieux.",
  },
  {
    icon: ShieldCheck,
    title: "Des offres de confiance",
    text: "Les entreprises sont vérifiées et les offres contrôlées contre les arnaques : les candidats te font confiance.",
  },
] as const;

const STEPS = [
  {
    title: "Crée ton compte entreprise",
    text: "Ton nom, ton e-mail professionnel et les informations de l’entreprise. Pas de mot de passe.",
  },
  {
    title: "On vérifie ton entreprise",
    text: "En général sous 2 jours ouvrés. Pendant ce temps, tu prépares tes offres.",
  },
  {
    title: "Publie et reçois les candidatures",
    text: "Tes offres sont proposées aux bons profils, et tu suis les candidatures au même endroit.",
  },
] as const;

const FAQ = [
  {
    q: "Combien ça coûte ?",
    a: "Créer ton compte et présenter ton entreprise est gratuit. Les tarifs de publication seront annoncés avant l’ouverture de l’espace recruteur à tous.",
  },
  {
    q: "Pourquoi vérifier mon entreprise ?",
    a: "Pour protéger les candidats contre les fausses offres. Une entreprise vérifiée porte le badge « Entreprise vérifiée » sur sa page et ses offres.",
  },
  {
    q: "Quels documents faut-il ?",
    a: "La raison sociale, la ville et, si tu l’as, le numéro RCCM et le site web. Notre équipe peut te contacter pour confirmer.",
  },
  {
    q: "Mes collègues peuvent-ils m’aider ?",
    a: "Oui : invite-les depuis la page Entreprise. Ils rejoignent ton espace avec leur propre adresse e-mail.",
  },
  {
    q: "J’ai déjà un compte candidat, puis-je l’utiliser ?",
    a: "Un compte sert à un seul usage. Pour recruter, crée un compte avec ton adresse e-mail professionnelle.",
  },
] as const;

/** M4 · Public recruiter page. Mockup m04-recruteurs-public is not available (see PROGRESS). */
export default function RecruitersPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 pt-8 pb-16 lg:gap-16 lg:pt-16">
      <section
        aria-labelledby="hero-title"
        className="text-center lg:text-left"
      >
        <p className="text-xs font-bold tracking-[0.2em] text-mint-700 uppercase">
          Espace recruteurs
        </p>
        <h1
          id="hero-title"
          className="mt-3 font-display text-[30px] leading-[1.08] font-extrabold tracking-tight text-balance text-navy sm:text-5xl lg:max-w-3xl"
        >
          Recrutez les bons profils,{" "}
          <span className="text-mint-600">déjà préparés</span>.
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base text-navy/80 sm:text-lg lg:mx-0">
          JobRadar accompagne les chercheurs d’emploi de Côte d’Ivoire, du CV à
          l’entretien. Tes offres arrivent devant des candidats prêts.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5 lg:justify-start">
          <ButtonLink href="/recruteurs/inscription" variant="accent">
            Publier une offre
          </ButtonLink>
          <ButtonLink href="/connexion?next=%2Frecrutement" variant="secondary">
            J’ai déjà un compte
          </ButtonLink>
        </div>
        <RecruiterDemoButton className="mx-auto mt-4 max-w-xs lg:mx-0" />
      </section>

      <section aria-labelledby="benefits-title">
        <h2 id="benefits-title" className="sr-only">
          Les avantages
        </h2>
        <ul className="grid gap-4 md:grid-cols-3">
          {BENEFITS.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <Card className="flex h-full flex-col gap-2 p-5">
                <span className="grid size-11 place-items-center rounded-full bg-mint-100 text-mint-700">
                  <Icon aria-hidden="true" className="size-6" />
                </span>
                <h3 className="font-display text-lg font-bold text-navy">
                  {title}
                </h3>
                <p className="text-muted">{text}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="steps-title" className="flex flex-col gap-4">
        <h2
          id="steps-title"
          className="font-display text-2xl font-extrabold text-navy"
        >
          Comment ça marche
        </h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title}>
              <Card
                tone={i === 0 ? "dark" : "default"}
                className="flex h-full gap-3 p-5"
              >
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-mint font-display font-extrabold text-navy"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-bold">{step.title}</h3>
                  <p className={i === 0 ? "text-white/80" : "text-muted"}>
                    {step.text}
                  </p>
                </div>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="price-title">
        <Card
          tone="tip"
          className="flex flex-col gap-2 p-5 md:flex-row md:items-center md:justify-between"
        >
          <div>
            <h2
              id="price-title"
              className="font-display text-xl font-extrabold text-navy"
            >
              Tarifs
            </h2>
            <p className="text-navy/80">
              Créer ton compte et la page de ton entreprise est gratuit. Les
              tarifs de publication seront annoncés avant l’ouverture à tous.
            </p>
          </div>
          <p className="flex items-center gap-2 font-semibold text-mint-700">
            <BadgeCheck aria-hidden="true" className="size-5" /> Sans engagement
          </p>
        </Card>
      </section>

      <section aria-labelledby="faq-title" className="flex flex-col gap-4">
        <h2
          id="faq-title"
          className="font-display text-2xl font-extrabold text-navy"
        >
          Questions fréquentes
        </h2>
        <div className="grid gap-3 lg:grid-cols-2">
          {FAQ.map(({ q, a }) => (
            <details
              key={q}
              className="group rounded-card border border-line bg-white p-4"
            >
              <summary className="flex min-h-11 cursor-pointer items-center font-bold text-navy">
                {q}
              </summary>
              <p className="mt-1 text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="text-center">
        <ButtonLink href="/recruteurs/inscription" variant="primary">
          Publier une offre
        </ButtonLink>
      </section>
    </div>
  );
}
