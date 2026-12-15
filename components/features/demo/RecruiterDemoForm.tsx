"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  startRecruiterDemoAction,
  type RecruiterDemoState,
} from "@/lib/demo/actions";

/** Client part of the recruiter demo button: shows the error when the demo is unavailable. */
export function RecruiterDemoForm({ className }: { className?: string }) {
  const [state, action] = useActionState<RecruiterDemoState>(
    startRecruiterDemoAction,
    {},
  );
  return (
    <form action={action} className={className}>
      <SubmitButton
        variant="secondary"
        className="w-full"
        pendingLabel="Ouverture de la démo…"
      >
        Visiter l’espace recruteur en démo
      </SubmitButton>
      {state.error ? (
        <p
          role="alert"
          className="mt-2 rounded-[14px] bg-danger-50 px-3 py-2 text-center text-sm text-danger"
        >
          {state.error}
        </p>
      ) : (
        <p className="mt-2 text-center text-sm text-muted">
          Une entreprise fictive avec ses offres et ses candidats.
        </p>
      )}
    </form>
  );
}
