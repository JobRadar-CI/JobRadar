import { Share, SquarePlus, Smartphone } from "lucide-react";
import { cn } from "@/lib/ui/cn";

const STEPS = [
  {
    icon: Share,
    title: "Touche le bouton Partager",
    text: "Le carré avec une flèche, en bas de Safari (en haut sur iPad).",
  },
  {
    icon: SquarePlus,
    title: "Choisis « Sur l’écran d’accueil »",
    text: "Fais défiler la liste si tu ne le vois pas tout de suite.",
  },
  {
    icon: Smartphone,
    title: "Touche « Ajouter »",
    text: "JobRadar apparaît avec les autres applis, en plein écran.",
  },
];

/** iPhone install guide in 3 steps (maquette m14-iphone-guide). Safari only. */
export function IosGuide({ className }: { className?: string }) {
  return (
    <ol className={cn("flex flex-col gap-3", className)}>
      {STEPS.map(({ icon: Icon, title, text }, i) => (
        <li key={title} className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-mint-100 font-display font-extrabold text-navy"
          >
            {i + 1}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2 font-bold text-navy">
              {title}
              <Icon aria-hidden="true" size={18} className="text-blue" />
            </span>
            <span className="block text-muted">{text}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Chrome, Firefox or an in-app browser on iPhone: only Safari can install. */
export function OpenInSafari({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "rounded-card border border-warn bg-warn-50 p-4 text-navy",
        className,
      )}
    >
      Sur iPhone, seule l’appli <strong>Safari</strong> peut installer JobRadar.
      Copie le lien de cette page et ouvre-la dans Safari.
    </p>
  );
}
