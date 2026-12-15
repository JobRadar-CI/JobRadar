"use client";

import { useActionState, useState } from "react";
import { Input } from "@/components/ui/Input";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  registerCompany,
  type RecruiterFormState,
} from "@/lib/recruiters/actions";
import { COMPANY_SECTORS, COMPANY_SIZES } from "@/lib/recruiters/schema";
import { fieldError, FormMessage, SelectField } from "./fields";

const SECTORS = COMPANY_SECTORS.map((s) => ({ value: s, label: s }));

/** M4 · Recruiter sign-up, step 2: the person and the company. */
export function CompanyRegistrationForm({
  defaultName,
  defaultPhone,
}: {
  defaultName: string;
  defaultPhone: string;
}) {
  const [state, action] = useActionState<RecruiterFormState, FormData>(
    registerCompany,
    {
      status: "idle",
    },
  );
  // Controlled values survive the form action's reset.
  const [v, setV] = useState({
    fullName: defaultName,
    phone: defaultPhone,
    jobTitle: "",
    name: "",
    sector: "",
    size: "",
    city: "",
    website: "",
    rccm: "",
  });
  const bind = (key: keyof typeof v) => ({
    name: key,
    value: v[key],
    onChange: (e: { target: { value: string } }) =>
      setV((s) => ({ ...s, [key]: e.target.value })),
    error: fieldError(state, key),
  });

  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-3 font-display text-lg font-bold text-navy">
          Toi
        </legend>
        <Input
          label="Ton nom complet"
          autoComplete="name"
          required
          {...bind("fullName")}
        />
        <Input
          label="Téléphone (facultatif)"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="07 08 12 34 56"
          hint="Pour que notre équipe puisse confirmer l’entreprise."
          {...bind("phone")}
        />
        <Input
          label="Ta fonction (facultatif)"
          placeholder="Responsable RH"
          {...bind("jobTitle")}
        />
      </fieldset>
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-3 font-display text-lg font-bold text-navy">
          L’entreprise
        </legend>
        <Input
          label="Raison sociale"
          autoComplete="organization"
          required
          {...bind("name")}
        />
        <SelectField
          label="Secteur"
          placeholder="Choisis un secteur"
          options={SECTORS}
          required
          {...bind("sector")}
        />
        <SelectField
          label="Taille"
          placeholder="Choisis une taille"
          options={COMPANY_SIZES}
          required
          {...bind("size")}
        />
        <Input
          label="Ville"
          placeholder="Abidjan"
          autoComplete="address-level2"
          required
          {...bind("city")}
        />
        <Input
          label="Site web (facultatif)"
          inputMode="url"
          placeholder="www.mon-entreprise.ci"
          {...bind("website")}
        />
        <Input
          label="Numéro RCCM (facultatif)"
          placeholder="CI-ABJ-2024-B-12345"
          hint="Il accélère la vérification."
          {...bind("rccm")}
        />
      </fieldset>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Création…" className="w-full">
        Créer mon espace recruteur
      </SubmitButton>
    </form>
  );
}
