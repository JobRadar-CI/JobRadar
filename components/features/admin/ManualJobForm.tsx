"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  createManualJobAction,
  type ManualJobState,
} from "@/lib/admin/actions";
import { CONTRACT_TYPES } from "@/lib/jobs/types";

const field =
  "min-h-12 w-full rounded-[14px] border border-line bg-white px-4 text-base text-navy focus:border-navy focus:outline-none";

/** Offer typed by an admin (manual source). Checked for scam signals like any other. */
export function ManualJobForm() {
  const [state, action] = useActionState<ManualJobState, FormData>(
    createManualJobAction,
    {
      status: "idle",
    },
  );
  return (
    <form action={action} className="grid gap-3 md:grid-cols-2">
      <Field label="Intitulé du poste *" name="title" required />
      <Field label="Entreprise *" name="company" required />
      <Field label="Ville" name="city" placeholder="Abidjan · Cocody" />
      <label className="flex flex-col gap-1 text-sm font-semibold text-navy">
        Contrat
        <select name="contract" className={field} defaultValue="">
          <option value="">Non précisé</option>
          {CONTRACT_TYPES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <Field
        label="Salaire minimum (FCFA / mois)"
        name="salaryMin"
        inputMode="numeric"
      />
      <Field
        label="Salaire maximum (FCFA / mois)"
        name="salaryMax"
        inputMode="numeric"
      />
      <label className="flex flex-col gap-1 text-sm font-semibold text-navy md:col-span-2">
        Description *
        <textarea
          name="description"
          required
          minLength={20}
          rows={6}
          className={`${field} py-3`}
        />
      </label>
      <Field
        label="Lien pour postuler (https://…)"
        name="applyUrl"
        type="url"
        className="md:col-span-2"
      />
      {state.status === "error" ? (
        <p role="alert" className="text-danger md:col-span-2">
          {state.message}
        </p>
      ) : null}
      <SubmitButton pendingLabel="Publication…" className="md:col-span-2">
        Publier l’offre
      </SubmitButton>
    </form>
  );
}

function Field({
  label,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label
      className={`flex flex-col gap-1 text-sm font-semibold text-navy ${className ?? ""}`}
    >
      {label}
      <input className={field} {...props} />
    </label>
  );
}
