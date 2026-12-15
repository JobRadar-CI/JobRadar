"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  applyViaJobRadarAction,
  type ApplyState,
} from "@/lib/applications/actions";

/** M5 · Answers to the offer's questions and the explicit sharing consent. */
export function ApplyForm({
  applicationId,
  lettre,
  questions,
}: {
  applicationId: string;
  lettre: string;
  questions: string[];
}) {
  const [state, action] = useActionState<ApplyState, FormData>(
    applyViaJobRadarAction,
    { error: null },
  );
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="applicationId" value={applicationId} />
      <input type="hidden" name="lettre" value={lettre} />
      {questions.map((q, i) => (
        <label key={q} className="flex flex-col gap-1 font-semibold text-navy">
          {q}
          <textarea
            name="answer"
            required
            maxLength={1000}
            rows={3}
            aria-describedby={`answer-help-${i}`}
            className="rounded-field border border-line bg-white px-3 py-2 text-base font-normal"
          />
          <span
            id={`answer-help-${i}`}
            className="text-sm font-normal text-muted"
          >
            Réponse courte et concrète, 1 000 caractères au plus.
          </span>
        </label>
      ))}
      <label className="flex min-h-11 items-start gap-3 text-navy">
        <input
          type="checkbox"
          name="consent"
          required
          className="mt-1 size-5 shrink-0 accent-[#081D35]"
        />
        <span>
          J’accepte que cette entreprise reçoive mon CV, ma lettre, mes réponses
          et mes coordonnées pour cette offre.
        </span>
      </label>
      {state.error ? (
        <p
          role="alert"
          className="rounded-field bg-danger-50 px-4 py-3 font-semibold text-[#b3262b]"
        >
          {state.error}
        </p>
      ) : null}
      <SubmitButton pendingLabel="Envoi en cours…">
        Envoyer ma candidature
      </SubmitButton>
    </form>
  );
}
