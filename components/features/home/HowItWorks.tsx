import Link from "next/link";
import {
  Briefcase,
  ChevronRight,
  FileText,
  MessageCircle,
  Search,
} from "lucide-react";

const STEPS = [
  {
    href: "/cv/editer",
    icon: FileText,
    title: "Crée ton CV",
    text: "Dépose le tien ou remplis tes informations, choisis un modèle, télécharge le PDF.",
  },
  {
    href: "/offres",
    icon: Search,
    title: "Regarde les offres",
    text: "Chaque offre qui te correspond a un score sur 100, expliqué.",
  },
  {
    href: "/candidatures",
    icon: Briefcase,
    title: "Suis tes candidatures",
    text: "Où tu as postulé et quand relancer.",
  },
  {
    href: "/radar",
    icon: MessageCircle,
    title: "Discute avec Radar",
    text: "Ton coach t’aide pour une lettre, un message ou un entretien.",
  },
];

/** Shown to a candidate who has not applied yet: what to do, in order. */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="flex flex-col gap-3">
      <h2 id="how-title" className="font-display text-xl font-bold text-navy">
        Comment ça marche
      </h2>
      <ol className="grid gap-3 lg:grid-cols-2">
        {STEPS.map(({ href, icon: Icon, title, text }, i) => (
          <li key={href}>
            <Link
              href={href}
              className="flex h-full items-center gap-3 rounded-card border border-line bg-white p-4 transition-transform duration-150 ease-soft hover:border-navy active:scale-[0.99]"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-mint-100 text-navy">
                <Icon aria-hidden="true" size={22} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-navy">
                  {i + 1}. {title}
                </span>
                <span className="block text-sm text-muted">{text}</span>
              </span>
              <ChevronRight
                aria-hidden="true"
                size={18}
                className="shrink-0 text-muted"
              />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
