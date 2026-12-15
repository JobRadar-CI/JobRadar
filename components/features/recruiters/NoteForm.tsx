"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  saveNoteAction,
  type NoteState,
} from "@/lib/recruiters/candidate-actions";

/** M5 · Internal note on a candidate (only the company's team sees it). */
export function NoteForm({
  inboundId,
  note,
}: {
  inboundId: string;
  note: string | null;
}) {
  const [state, action] = useActionState<NoteState, FormData>(saveNoteAction, {
    status: "idle",
    message: "",
  });
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="inboundId" value={inboundId} />
      <label className="flex flex-col gap-1 text-sm font-semibold text-navy">
        Note interne (invisible pour le candidat)
        <textarea
          name="note"
          rows={3}
          maxLength={2000}
          defaultValue={note ?? ""}
          className="rounded-field border border-line bg-white px-3 py-2 text-base font-normal"
        />
      </label>
      {state.status !== "idle" ? (
        <p
          role={state.status === "ok" ? "status" : "alert"}
          className={
            state.status === "ok"
              ? "text-sm font-semibold text-mint-700"
              : "text-sm font-semibold text-[#b3262b]"
          }
        >
          {state.message}
        </p>
      ) : null}
      <SubmitButton pendingLabel="…" variant="secondary">
        Enregistrer la note
      </SubmitButton>
    </form>
  );
}
