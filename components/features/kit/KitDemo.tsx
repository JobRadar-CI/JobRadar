"use client";

import { useState, type ReactNode } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { RadarMark, Wordmark } from "@/components/ui/Logo";
import { OtpInput } from "@/components/ui/OtpInput";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { Skeleton } from "@/components/ui/Skeleton";
import { Stepper } from "@/components/ui/Stepper";
import { useToast } from "@/components/ui/Toast";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-bold tracking-[0.2em] text-mint-700 uppercase">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Visual inventory of the design-system primitives (route /kit). */
export function KitDemo() {
  const [code, setCode] = useState("4829");
  const toast = useToast();
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-8 px-4 py-8">
      <h1 className="font-display text-3xl font-extrabold">
        Composants JobRadar
      </h1>

      <Section title="Logo">
        <div className="flex flex-wrap items-center gap-4">
          <Wordmark />
          <span className="rounded-card bg-navy p-3">
            <Wordmark onDark />
          </span>
          <RadarMark size={48} tone="light" />
        </div>
      </Section>

      <Section title="Boutons">
        <Button block>Télécharger mon CV</Button>
        <Button variant="secondary" block>
          Modifier un passage
        </Button>
        <div className="rounded-card bg-navy p-4">
          <ButtonLink href="/inscription" variant="accent" block>
            Commencer gratuitement
          </ButtonLink>
        </div>
      </Section>

      <Section title="Pastilles">
        <div className="flex flex-wrap gap-2">
          <Chip tone="mint">Prêt</Chip>
          <Chip tone="dark">Pour toi</Chip>
          <Chip tone="warn">À relancer</Chip>
          <Chip tone="danger">Suspecte</Chip>
          <Chip tone="blue">Source vérifiée</Chip>
          <Chip>CDI</Chip>
        </div>
      </Section>

      <Section title="Anneaux de score">
        <div className="flex items-center gap-4">
          <ScoreRing score={94} />
          <ScoreRing score={76} size={56} />
          <ScoreRing score={58} size={72} />
        </div>
      </Section>

      <Section title="Cartes">
        <Card>
          <p className="font-bold">Responsable entrepôt</p>
          <p className="text-sm text-muted">
            Lagune Logistique · Yopougon · CDI
          </p>
        </Card>
        <Card tone="tip">
          <p>
            <strong>Prochaine action :</strong> relance Banque Akwaba, ta
            candidature date de 7 jours.
          </p>
        </Card>
      </Section>

      <Section title="Champs">
        <Input
          label="Ton nom complet"
          placeholder="Aya Koné"
          autoComplete="name"
        />
        <Input
          label="Numéro de téléphone"
          inputMode="tel"
          placeholder="07 08 12 34 56"
          hint="Format ivoirien : 10 chiffres."
        />
        <OtpInput
          value={code}
          onChange={setCode}
          label="Code reçu sur WhatsApp"
        />
      </Section>

      <Section title="Étapes">
        <Stepper total={4} current={2} />
      </Section>

      <Section title="Chargement">
        <Skeleton className="h-20" />
        <Skeleton className="h-4 w-2/3" />
      </Section>

      <Section title="Confirmation">
        <Button variant="secondary" onClick={() => toast("Offre sauvegardée")}>
          Afficher un toast
        </Button>
      </Section>

      <Section title="État vide">
        <EmptyState
          title="Pas encore d’offre ?"
          action={<ButtonLink href="/profil">Compléter mon profil</ButtonLink>}
        >
          Complète ton profil : Radar te proposera les offres qui te
          correspondent.
        </EmptyState>
      </Section>
    </main>
  );
}
