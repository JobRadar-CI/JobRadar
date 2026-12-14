"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Copy, EllipsisVertical, MonitorDown } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { IosGuide, OpenInSafari } from "./IosGuide";
import { promptInstall, useInstallState } from "./install-store";

/** /installer: the right install method for this phone or computer (M14). */
export function InstallGuide() {
  const state = useInstallState();
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!state.ready) return <Skeleton className="h-48 w-full rounded-card" />;

  if (state.standalone || done)
    return (
      <Card className="flex flex-col items-start gap-3">
        <p className="flex items-center gap-2 font-display text-lg font-bold text-navy">
          <Check aria-hidden="true" className="text-mint-600" />
          JobRadar est installé
        </p>
        <p className="text-muted">
          Retrouve l’icône JobRadar sur ton écran d’accueil.
        </p>
        <Link href="/accueil" className={buttonClasses("primary", "md")}>
          Ouvrir mon espace
        </Link>
      </Card>
    );

  if (state.platform === "ios-safari")
    return (
      <Card className="flex flex-col gap-4">
        <h2 className="font-display text-lg font-bold text-navy">
          Sur ton iPhone, avec Safari
        </h2>
        <IosGuide />
      </Card>
    );

  if (state.platform === "ios-other")
    return (
      <Card className="flex flex-col gap-3">
        <OpenInSafari />
        <Button
          variant="secondary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(window.location.href);
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? (
            <Check aria-hidden="true" size={18} />
          ) : (
            <Copy aria-hidden="true" size={18} />
          )}
          {copied ? "Lien copié" : "Copier le lien"}
        </Button>
      </Card>
    );

  if (state.platform === "android")
    return (
      <Card className="flex flex-col gap-4">
        <h2 className="font-display text-lg font-bold text-navy">
          Sur ton téléphone Android
        </h2>
        {state.canPrompt ? (
          <Button
            className="w-full"
            onClick={async () => setDone(await promptInstall())}
          >
            Installer l’appli
          </Button>
        ) : (
          <ol className="flex list-decimal flex-col gap-2 pl-5 text-navy">
            <li>
              Ouvre cette page dans <strong>Chrome</strong>.
            </li>
            <li>
              Touche le menu{" "}
              <EllipsisVertical
                aria-label="trois points"
                size={18}
                className="inline align-text-bottom"
              />{" "}
              en haut à droite.
            </li>
            <li>
              Choisis <strong>« Installer l’application »</strong> (ou « Ajouter
              à l’écran d’accueil »).
            </li>
          </ol>
        )}
      </Card>
    );

  return (
    <Card className="flex flex-col gap-4">
      <h2 className="font-display text-lg font-bold text-navy">
        Sur ton ordinateur
      </h2>
      {state.canPrompt ? (
        <Button
          className="w-full sm:w-auto"
          onClick={async () => setDone(await promptInstall())}
        >
          <MonitorDown aria-hidden="true" size={18} />
          Installer l’appli
        </Button>
      ) : (
        <p className="text-navy">
          Dans Chrome ou Edge, clique sur l’icône d’installation à droite de la
          barre d’adresse, puis sur « Installer ».
        </p>
      )}
      <p className="text-muted">
        Sur ton téléphone, ouvre simplement cette page : la bonne méthode
        s’affiche.
      </p>
    </Card>
  );
}
