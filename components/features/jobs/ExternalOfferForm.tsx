"use client";

import { useActionState, useState } from "react";
import { ClipboardPaste, Link2 } from "lucide-react";
import { ButtonLink, buttonClasses } from "@/components/ui/Button";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  analyseExternalOffer,
  saveExternalOffer,
  type AnalyseState,
  type SaveState,
} from "@/lib/jobs/external/actions";
import type { ExternalDraft } from "@/lib/jobs/external/extract";
import { CONTRACT_TYPES } from "@/lib/jobs/types";
import { cn } from "@/lib/ui/cn";

const FIELD =
  "min-h-12 w-full min-w-0 rounded-field border border-line bg-white px-4 text-base text-navy placeholder:text-muted focus:border-navy focus:ring-4 focus:ring-navy/10 focus:outline-none";
const LABEL = "text-sm font-semibold text-navy";
const EMPTY_HINT = "Pas trouvé dans l’annonce : complète si tu le sais.";

/** Paste a link or the text of an offer, then check the fields before saving. */
export function ExternalOfferForm() {
  const [state, analyse] = useActionState<AnalyseState, FormData>(
    analyseExternalOffer,
    { status: "idle" },
  );
  const [cancelled, setCancelled] = useState<string | null>(null);

  if (state.status === "draft" && cancelled !== state.key)
    return (
      <DraftForm
        key={state.key}
        draft={state.draft}
        onCancel={() => setCancelled(state.key)}
      />
    );

  const needText = state.status === "need_text";
  return (
    <form
      action={analyse}
      className="flex flex-col gap-3 rounded-card border border-line bg-white p-4"
    >
      <div>
        <h2 className="font-display text-lg font-bold text-navy">
          Ajouter une offre vue ailleurs
        </h2>
        <p className="text-muted">
          Facebook, WhatsApp, site d’entreprise, affiche… Colle le lien ou le
          texte : Radar remplit la fiche et calcule ton score.
        </p>
      </div>
      {needText ? (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-field bg-warn-50 p-3 text-navy"
        >
          <ClipboardPaste
            aria-hidden="true"
            size={20}
            className="mt-0.5 shrink-0 text-[#9a5b00]"
          />
          {state.message}
        </p>
      ) : null}
      <label htmlFor="offre-source" className="sr-only">
        Lien ou texte de l’annonce
      </label>
      <textarea
        id="offre-source"
        name="source"
        key={needText ? "text" : "any"}
        required
        rows={needText ? 7 : 4}
        maxLength={20_000}
        autoFocus={needText}
        placeholder={
          needText
            ? "Colle ici tout le texte de l’annonce"
            : "Colle un lien (https://…) ou le texte de l’annonce"
        }
        className={cn(FIELD, "py-3 leading-relaxed")}
      />
      {needText && state.sourceUrl ? (
        <input type="hidden" name="sourceUrl" value={state.sourceUrl} />
      ) : null}
      {state.status === "error" ? (
        <p role="alert" className="text-danger">
          {state.message}
        </p>
      ) : null}
      {state.status === "quota" ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-2 rounded-field bg-mint-100 p-3 text-navy"
        >
          <p>
            <strong>Tes offres externes du mois sont utilisées.</strong> Avec un
            pass, ajoute-en autant que tu veux.
          </p>
          <ButtonLink
            href="/offres/externes?limite=externes"
            variant="secondary"
            size="compact"
          >
            Voir les pass
          </ButtonLink>
        </div>
      ) : null}
      <SubmitButton
        pendingLabel="Radar lit l’annonce…"
        className="w-full sm:w-auto sm:self-start"
      >
        <Link2 aria-hidden="true" size={20} />
        Ajouter
      </SubmitButton>
      <p className="text-sm text-muted">
        L’offre reste privée : toi seul la vois. Le texte de l’annonce sert
        seulement à remplir la fiche.
      </p>
    </form>
  );
}

function DraftForm({
  draft,
  onCancel,
}: {
  draft: ExternalDraft;
  onCancel: () => void;
}) {
  const [state, save] = useActionState<SaveState, FormData>(saveExternalOffer, {
    status: "idle",
  });
  const back = state.status === "invalid" ? state.fields : null;
  const value = (name: string, fallback: string | number | null | undefined) =>
    back ? (back[name] ?? "") : fallback == null ? "" : String(fallback);
  const empty = (v: unknown) =>
    !back && (v == null || v === "" || (Array.isArray(v) && !v.length));

  return (
    <form
      action={save}
      className="flex flex-col gap-4 rounded-card border border-line bg-white p-4"
      noValidate
    >
      <div>
        <h2 className="font-display text-lg font-bold text-navy">
          Vérifie la fiche
        </h2>
        <p className="text-muted">
          Radar a seulement repris ce qui est écrit dans l’annonce. Corrige ou
          complète, puis enregistre.
        </p>
      </div>
      <input
        type="hidden"
        name="sourceUrl"
        value={value("sourceUrl", draft.sourceUrl)}
      />
      <Field
        label="Poste (obligatoire)"
        name="title"
        defaultValue={value("title", draft.title)}
        required
        empty={empty(draft.title)}
      />
      <Field
        label="Entreprise"
        name="company"
        defaultValue={value("company", draft.company)}
        empty={empty(draft.company)}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Ville"
          name="city"
          defaultValue={value("city", draft.city)}
          empty={empty(draft.city)}
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ext-contract" className={LABEL}>
            Type de contrat
          </label>
          <select
            id="ext-contract"
            name="contractType"
            defaultValue={value("contractType", draft.contractType)}
            className={FIELD}
          >
            <option value="">Non précisé</option>
            {CONTRACT_TYPES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>
      <fieldset className="flex flex-col gap-1.5">
        <legend className={LABEL}>Salaire mensuel (FCFA)</legend>
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="De"
            name="salaryMin"
            inputMode="numeric"
            defaultValue={value("salaryMin", draft.salaryMin)}
            srLabel
          />
          <Field
            label="À"
            name="salaryMax"
            inputMode="numeric"
            defaultValue={value("salaryMax", draft.salaryMax)}
            srLabel
          />
        </div>
        {empty(draft.salaryMin) && empty(draft.salaryMax) ? (
          <p className="text-sm text-muted">
            Pas indiqué dans l’annonce : laisse vide si tu ne sais pas.
          </p>
        ) : null}
      </fieldset>
      <Field
        label="Compétences demandées"
        name="skills"
        defaultValue={value("skills", draft.skills.join(", "))}
        hint="Sépare-les par des virgules."
        empty={empty(draft.skills)}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Date limite"
          name="deadline"
          type="date"
          defaultValue={value("deadline", draft.deadline)}
          empty={empty(draft.deadline)}
        />
        <Field
          label="Contact (e-mail, téléphone)"
          name="contact"
          defaultValue={value("contact", draft.contact)}
          empty={empty(draft.contact)}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="ext-description" className={LABEL}>
          Texte de l’annonce
        </label>
        <textarea
          id="ext-description"
          name="description"
          rows={6}
          maxLength={8000}
          defaultValue={value("description", draft.description)}
          className={cn(FIELD, "py-3 leading-relaxed")}
        />
      </div>
      {state.status === "invalid" ? (
        <p role="alert" className="text-danger">
          {state.message}
        </p>
      ) : null}
      <div className="flex flex-col gap-2 sm:flex-row">
        <SubmitButton pendingLabel="Enregistrement…" className="sm:flex-1">
          Enregistrer et voir mon score
        </SubmitButton>
        <button
          type="button"
          onClick={onCancel}
          className={buttonClasses("secondary", "md")}
        >
          Annuler
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  defaultValue,
  hint,
  empty,
  srLabel,
  required,
  type = "text",
  inputMode,
}: {
  label: string;
  name: string;
  defaultValue: string;
  hint?: string;
  empty?: boolean;
  srLabel?: boolean;
  required?: boolean;
  type?: string;
  inputMode?: "numeric" | "text";
}) {
  const id = `ext-${name}`;
  const help = empty ? EMPTY_HINT : hint;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className={srLabel ? "sr-only" : LABEL}>
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        inputMode={inputMode}
        required={required}
        defaultValue={defaultValue}
        placeholder={srLabel ? label : undefined}
        aria-describedby={help ? `${id}-hint` : undefined}
        className={cn(FIELD, empty && "border-dashed")}
      />
      {help ? (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {help}
        </p>
      ) : null}
    </div>
  );
}
