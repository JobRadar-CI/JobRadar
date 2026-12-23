import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  Bell,
  BellRing,
  ChevronRight,
  CircleHelp,
  CreditCard,
  FileText,
  KeyRound,
  Search,
  ShieldCheck,
  Smartphone,
  UserRound,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import { SignOutButton } from "@/components/features/auth/SignOutButton";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { Avatar, CompletenessBar } from "@/components/features/profile/Avatar";
import { ThemeChoice } from "@/components/features/theme/ThemeSwitch";
import { Card } from "@/components/ui/Card";
import { userSession } from "@/lib/applications/queries";
import { COMPLETE_ENOUGH } from "@/lib/profile/completeness";
import { getProfileOverview } from "@/lib/profile/queries";
import { cn } from "@/lib/ui/cn";

export const metadata: Metadata = { title: "Profil" };

type Item = {
  href: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  /** Hidden inside the installed app (display-mode: standalone). */
  browserOnly?: boolean;
};

const ITEMS: Item[] = [
  {
    href: "/profil/recherche",
    label: "Ma recherche",
    hint: "Postes, contrats, villes, salaire, disponibilité",
    icon: Search,
  },
  {
    href: "/profil/informations",
    label: "Mes informations",
    hint: "Nom, téléphone, ville, photo",
    icon: UserRound,
  },
  {
    href: "/profil/cv",
    label: "Mon CV",
    hint: "Télécharger, modifier, partager, versions",
    icon: FileText,
  },
  {
    href: "/profil/abonnement",
    label: "Mon abonnement",
    hint: "Gratuit ou pass, et ce que tu as utilisé",
    icon: CreditCard,
  },
  {
    href: "/profil/notifications",
    label: "Notifications",
    hint: "Nouvelles offres et rappels de relance",
    icon: Bell,
  },
  {
    href: "/profil/alertes",
    label: "Mes alertes",
    hint: "Recherches enregistrées et fréquence des alertes",
    icon: BellRing,
  },
  {
    href: "/profil/confidentialite",
    label: "Confidentialité",
    hint: "Analyse par Radar, visibilité, tes données",
    icon: ShieldCheck,
  },
  {
    href: "/profil/mot-de-passe",
    label: "Mot de passe",
    hint: "Te connecter sans attendre d’e-mail",
    icon: KeyRound,
  },
  {
    href: "/installer",
    label: "Installer l’appli",
    hint: "Sur ton écran d’accueil, sans store, 1 Mo",
    icon: Smartphone,
    browserOnly: true,
  },
  {
    href: "/hors-ligne",
    label: "Hors ligne",
    hint: "Tes offres gardées et ton CV, même sans réseau",
    icon: WifiOff,
  },
  {
    href: "/radar",
    label: "Aide",
    hint: "Une question ? Demande à Radar",
    icon: CircleHelp,
  },
];

export default async function ProfilePage() {
  const s = await userSession();
  if (!s) redirect("/connexion?next=/profil");
  const { profile, completeness, avatarUrl } = await getProfileOverview(
    s.db,
    s.userId,
  );
  const roles = profile?.target_roles?.length
    ? profile.target_roles
    : profile?.target_role
      ? [profile.target_role]
      : [];
  const next = completeness.missing[0];

  return (
    <>
      <ScreenHeader title="Ton profil" backHref="/accueil" />
      <div className="flex flex-col gap-5 px-4 pt-5 pb-8 lg:grid lg:grid-cols-[minmax(0,380px)_1fr] lg:items-start lg:gap-8 lg:px-8">
        <Card className="flex flex-col gap-4 lg:sticky lg:top-20">
          <div className="flex items-center gap-4">
            <Avatar name={profile?.full_name} url={avatarUrl} size={64} />
            <div className="min-w-0">
              <h2 className="font-display text-xl font-extrabold text-navy">
                {profile?.full_name || "Ton profil"}
              </h2>
              <p className="text-muted">
                {roles.length ? roles.join(" · ") : "Poste visé à préciser"}
              </p>
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-sm font-semibold text-navy">
              Profil complété
            </p>
            <CompletenessBar percent={completeness.percent} />
            {next ? (
              <p className="mt-2 text-sm text-muted">
                {completeness.percent < COMPLETE_ENOUGH
                  ? "Complète ta recherche pour des offres plus justes. Prochaine étape : "
                  : "Encore un détail : "}
                <Link
                  href={next.href}
                  className="font-semibold text-blue underline"
                >
                  {next.label}
                </Link>
              </p>
            ) : (
              <p className="mt-2 text-sm text-mint-700">
                Ton profil est complet : Radar te propose les offres les plus
                justes.
              </p>
            )}
          </div>
        </Card>

        <div className="flex flex-col gap-5">
          <nav aria-label="Mon espace" className="grid gap-2 md:grid-cols-2">
            {ITEMS.map(({ href, label, hint, icon: Icon, browserOnly }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex min-h-16 items-center gap-3 rounded-card border border-line bg-white px-4 py-3 hover:border-navy",
                  browserOnly && "hide-in-app",
                )}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-bg text-navy">
                  <Icon aria-hidden="true" size={20} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-navy">{label}</span>
                  <span className="block text-sm text-muted">{hint}</span>
                </span>
                <ChevronRight
                  aria-hidden="true"
                  size={20}
                  className="text-muted"
                />
              </Link>
            ))}
          </nav>
          <section aria-labelledby="look-title" className="flex flex-col gap-2">
            <h2 id="look-title" className="font-bold text-navy">
              Apparence
            </h2>
            <ThemeChoice />
          </section>
          <SignOutButton />
        </div>
      </div>
    </>
  );
}
