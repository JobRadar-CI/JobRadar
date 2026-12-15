"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  acceptInvitation,
  type RecruiterFormState,
} from "@/lib/recruiters/actions";
import { FormMessage } from "./fields";

export function AcceptInvitationForm({ token }: { token: string }) {
  const [state, action] = useActionState<RecruiterFormState, FormData>(
    acceptInvitation,
    {
      status: "idle",
    },
  );
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Un instant…" className="w-full">
        Rejoindre l’entreprise
      </SubmitButton>
    </form>
  );
}
