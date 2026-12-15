"use client";

import { useActionState, useState } from "react";
import { Input } from "@/components/ui/Input";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  inviteMember,
  type RecruiterFormState,
} from "@/lib/recruiters/actions";
import { fieldError, FormMessage } from "./fields";

export function InviteForm() {
  const [state, action] = useActionState<RecruiterFormState, FormData>(
    inviteMember,
    { status: "idle" },
  );
  const [email, setEmail] = useState("");
  return (
    <form action={action} className="flex flex-col gap-3" noValidate>
      <Input
        name="email"
        type="email"
        inputMode="email"
        label="Inviter un collègue"
        placeholder="collegue@entreprise.ci"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={fieldError(state, "email")}
      />
      <FormMessage state={state} />
      {state.status === "ok" && state.link ? (
        <p className="rounded-field border border-line bg-white px-4 py-3 text-sm break-all text-navy select-all">
          {state.link}
        </p>
      ) : null}
      <SubmitButton
        pendingLabel="Invitation…"
        variant="secondary"
        className="md:self-start"
      >
        Créer l’invitation
      </SubmitButton>
    </form>
  );
}
