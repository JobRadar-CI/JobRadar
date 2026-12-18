import type { Metadata } from "next";
import { Bell, Smartphone, WifiOff } from "lucide-react";
import { InstallGuide } from "@/components/features/pwa/InstallGuide";

export const metadata: Metadata = {
  title: "Installer l’appli",
  description:
    "Installe JobRadar sur ton téléphone Android ou ton iPhone, sans passer par un store : gratuit, moins de 1 Mo.",
};

const PERKS = [
  {
    icon: Smartphone,
    text: "Une icône sur ton écran d’accueil, en plein écran",
  },
  { icon: WifiOff, text: "Tes offres gardées et ton CV, même sans réseau" },
  { icon: Bell, text: "Les alertes d’offres (sur iPhone, une fois installée)" },
];

/** Shareable install page (M14): detects the device and shows the right method. */
export default function InstallPage() {
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6 px-4 pt-6 pb-12 lg:grid-cols-2 lg:items-start lg:gap-10 lg:pt-12">
      <div>
        <p className="text-sm font-bold tracking-[0.14em] text-mint-700 uppercase">
          Sans store · gratuit · 1 Mo
        </p>
        <h1 className="mt-1 font-display text-3xl leading-tight font-extrabold text-navy">
          Installe JobRadar sur ton téléphone
        </h1>
        <p className="mt-2 text-muted">
          JobRadar s’installe directement depuis ton navigateur, comme une vraie
          appli.
        </p>
        <ul className="mt-5 flex flex-col gap-3">
          {PERKS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 text-navy">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mint-100">
                <Icon aria-hidden="true" size={20} />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </div>
      <InstallGuide />
    </div>
  );
}
