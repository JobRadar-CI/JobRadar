"use client";

import { useActionState, useState } from "react";
import { Input } from "@/components/ui/Input";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  updateRecruiterAccount,
  type RecruiterFormState,
} from "@/lib/recruiters/actions";
import { fieldError, FormMessage } from "./fields";

export function AccountForm({
  fullName,
  phone,
}: {
  fullName: string;
  phone: string;
}) {
  const [state, action] = useActionState<RecruiterFormState, FormData>(
    updateRecruiterAccount,
    { status: "idle" },
  );
  const [v, setV] = useState({ fullName, phone });
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <Input
        name="fullName"
        label="Ton nom complet"
        autoComplete="name"
        value={v.fullName}
        onChange={(e) => setV((s) => ({ ...s, fullName: e.target.value }))}
        error={fieldError(state, "fullName")}
      />
      <Input
        name="phone"
        label="Téléphone (facultatif)"
        inputMode="tel"
        autoComplete="tel-national"
        value={v.phone}
        onChange={(e) => setV((s) => ({ ...s, phone: e.target.value }))}
        error={fieldError(state, "phone")}
      />
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Enregistrement…" className="md:self-start">
        Enregistrer
      </SubmitButton>
    </form>
  );
}
