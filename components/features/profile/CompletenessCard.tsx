import Link from "next/link";
import { CompletenessBar } from "@/components/features/profile/Avatar";
import { buttonClasses } from "@/components/ui/Button";

/** Home screen nudge while the profile is under 80 % complete (M2). */
export function CompletenessCard({
  percent,
  href,
}: {
  percent: number;
  href: string;
}) {
  return (
    <section
      aria-labelledby="completeness-title"
      className="flex flex-col gap-3 rounded-card border border-line bg-white p-4"
    >
      <div>
        <h2 id="completeness-title" className="font-bold text-navy">
          Complète ta recherche pour des offres plus justes
        </h2>
        <p className="text-sm text-muted">
          Poste visé, contrats, ville, salaire : Radar s’en sert pour noter
          chaque offre.
        </p>
      </div>
      <CompletenessBar percent={percent} />
      <Link href={href} className={buttonClasses("primary", "md", "w-full")}>
        Compléter ma recherche
      </Link>
    </section>
  );
}
