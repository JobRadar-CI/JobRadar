"use client";

import { useActionState, useState } from "react";
import { Input } from "@/components/ui/Input";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  updateCompany,
  type RecruiterFormState,
} from "@/lib/recruiters/actions";
import type { Company } from "@/lib/recruiters/queries";
import { COMPANY_SECTORS, COMPANY_SIZES } from "@/lib/recruiters/schema";
import { fieldError, FormMessage, SelectField, TextareaField } from "./fields";

const SECTORS = COMPANY_SECTORS.map((s) => ({ value: s, label: s }));

export function CompanyEditForm({ company }: { company: Company }) {
  const [state, action] = useActionState<RecruiterFormState, FormData>(
    updateCompany,
    { status: "idle" },
  );
  const [v, setV] = useState({
    name: company.name,
    sector: company.sector ?? "",
    size: company.size ?? "",
    city: company.city ?? "",
    website: company.website ?? "",
    rccm: company.rccm ?? "",
    description: company.description ?? "",
    benefits: company.benefits ?? "",
  });
  const bind = (key: keyof typeof v) => ({
    name: key,
    value: v[key],
    onChange: (e: { target: { value: string } }) =>
      setV((s) => ({ ...s, [key]: e.target.value })),
    error: fieldError(state, key),
  });
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <Input
        label="Raison sociale"
        hint={
          company.status === "verified"
            ? "La changer relance la vérification."
            : undefined
        }
        required
        {...bind("name")}
      />
      <div className="grid gap-4 md:grid-cols-2">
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
        <Input label="Ville" required {...bind("city")} />
        <Input
          label="Site web (facultatif)"
          inputMode="url"
          {...bind("website")}
        />
        <Input label="Numéro RCCM (facultatif)" {...bind("rccm")} />
      </div>
      <TextareaField
        label="Présentation"
        placeholder="Ce que fait l’entreprise, ses valeurs, l’équipe…"
        maxLength={2000}
        hint={`${v.description.length}/2000 caractères`}
        {...bind("description")}
      />
      <TextareaField
        label="Avantages pour les salariés (facultatif)"
        placeholder="Transport, assurance santé, formation…"
        maxLength={1000}
        {...bind("benefits")}
      />
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Enregistrement…" className="md:self-start">
        Enregistrer
      </SubmitButton>
    </form>
  );
}
