import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { resetEditedCv, saveEditedCv } from "@/lib/cv/edit-actions";
import { getImprovedCv } from "@/lib/cv/improved";
import { formatPeriod } from "@/lib/cv/pdf/format";

export const metadata: Metadata = { title: "Modifier mon CV" };

function TextArea({
  label,
  name,
  defaultValue,
  hint,
  rows = 4,
  maxLength,
}: {
  label: string;
  name: string;
  defaultValue: string;
  hint?: string;
  rows?: number;
  maxLength?: number;
}) {
  const id = `field-${name}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-navy">
        {label}
      </label>
      <textarea
        id={id}
        name={name}
        rows={rows}
        maxLength={maxLength}
        defaultValue={defaultValue}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="rounded-field border border-line bg-white px-4 py-3 text-base text-navy transition-[border-color,box-shadow] duration-150 ease-soft focus:border-navy focus:ring-4 focus:ring-navy/10 focus:outline-none"
      />
      {hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export default async function EditCvPage({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string; depuis?: string }>;
}) {
  const { erreur, depuis } = await searchParams;
  const fromSpace = depuis === "cv";
  const cv = await getImprovedCv();
  if (!cv) redirect("/onboarding/cv");
  const { profile } = cv;

  return (
    <>
      <ScreenHeader
        title="Modifier mon CV"
        backHref={fromSpace ? "/profil/cv" : "/onboarding/cv-refait"}
      />
      <form
        action={saveEditedCv}
        className="flex flex-1 flex-col gap-5 px-4 pt-5 pb-6"
      >
        <input type="hidden" name="cvId" value={cv.id} />
        {fromSpace ? <input type="hidden" name="depuis" value="cv" /> : null}
        <p className="text-muted">
          Corrige ou complète ce que tu veux. Vide un titre pour retirer une
          ligne. Ce que tu écris ici remplace la version de Radar.
        </p>
        {erreur ? (
          <p
            role="alert"
            className="rounded-[14px] bg-danger-50 px-4 py-3 text-[#b3262b]"
          >
            L’enregistrement n’a pas marché. Vérifie qu’aucun texte n’est trop
            long, puis réessaie.
          </p>
        ) : null}

        <Card className="flex flex-col gap-4">
          <h2 className="font-bold text-navy">Toi</h2>
          <Input
            label="Nom complet"
            name="fullName"
            defaultValue={profile.identity.fullName ?? ""}
            maxLength={120}
            autoComplete="name"
          />
          <Input
            label="Poste visé ou métier"
            name="headline"
            defaultValue={profile.headline ?? ""}
            maxLength={200}
          />
          <Input
            label="Téléphone"
            name="phone"
            type="tel"
            defaultValue={profile.identity.phone ?? ""}
            maxLength={40}
            autoComplete="tel"
          />
          <Input
            label="E-mail"
            name="email"
            type="email"
            defaultValue={profile.identity.email ?? ""}
            maxLength={200}
            autoComplete="email"
          />
          <Input
            label="Ville"
            name="city"
            defaultValue={profile.identity.city ?? ""}
            maxLength={80}
          />
          <TextArea
            label="Profil"
            name="summary"
            defaultValue={profile.summary ?? ""}
            maxLength={1500}
            rows={5}
          />
        </Card>

        {profile.experiences.map((job, i) => (
          <Card key={`${job.title}-${i}`} className="flex flex-col gap-4">
            <h2 className="font-bold text-navy">
              Expérience {i + 1}
              {job.start ? (
                <span className="block text-sm font-normal text-muted">
                  {formatPeriod(job)}
                </span>
              ) : null}
            </h2>
            <Input
              label="Poste"
              name={`exp-${i}-title`}
              defaultValue={job.title}
              maxLength={160}
            />
            <Input
              label="Entreprise"
              name={`exp-${i}-company`}
              defaultValue={job.company ?? ""}
              maxLength={160}
            />
            <Input
              label="Ville"
              name={`exp-${i}-city`}
              defaultValue={job.city ?? ""}
              maxLength={80}
            />
            <TextArea
              label="Ce que tu as fait"
              name={`exp-${i}-bullets`}
              defaultValue={job.bullets.join("\n")}
              hint="Une réalisation par ligne."
            />
          </Card>
        ))}

        {profile.education.length ? (
          <Card className="flex flex-col gap-4">
            <h2 className="font-bold text-navy">Formation</h2>
            {profile.education.map((edu, i) => (
              <div key={`${edu.degree}-${i}`} className="flex flex-col gap-3">
                <Input
                  label={`Diplôme ${i + 1}${edu.year ? ` (${edu.year})` : ""}`}
                  name={`edu-${i}-degree`}
                  defaultValue={edu.degree}
                  maxLength={200}
                />
                <Input
                  label="École"
                  name={`edu-${i}-school`}
                  defaultValue={edu.school ?? ""}
                  maxLength={200}
                />
              </div>
            ))}
          </Card>
        ) : null}

        <Card className="flex flex-col gap-4">
          <h2 className="font-bold text-navy">Compétences et langues</h2>
          <TextArea
            label="Compétences"
            name="skills"
            defaultValue={profile.skills.join(", ")}
            hint="Sépare-les par des virgules."
            rows={3}
          />
          <TextArea
            label="Langues"
            name="languages"
            defaultValue={profile.languages.join(", ")}
            hint="Ex. : Français (courant), Anglais (notions)."
            rows={2}
          />
          <TextArea
            label="Certifications"
            name="certifications"
            defaultValue={profile.certifications.join("\n")}
            hint="Une par ligne."
            rows={2}
          />
        </Card>

        <div className="mt-auto flex flex-col gap-3 pt-2">
          <Button type="submit" block>
            Enregistrer mes modifications
          </Button>
          <ButtonLink href="/onboarding/cv-refait" variant="secondary" block>
            Annuler
          </ButtonLink>
          {cv.userEdited ? (
            <Button
              type="submit"
              formAction={resetEditedCv}
              variant="ghost"
              block
            >
              Revenir à la version de Radar
            </Button>
          ) : null}
        </div>
      </form>
    </>
  );
}
