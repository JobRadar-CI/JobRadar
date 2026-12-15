"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Chip } from "@/components/ui/Chip";
import { useToast } from "@/components/ui/Toast";
import { setStageAction } from "@/lib/recruiters/candidate-actions";
import {
  STAGE_LABELS,
  STAGE_TONES,
  STAGES,
  type Stage,
} from "@/lib/recruiters/pipeline";

const inputClass =
  "min-h-12 rounded-field border border-line bg-white px-3 text-base text-navy";

/** M5 · Pipeline buttons: instant change, interview asks a date and a place first. */
export function StageControl({
  inboundId,
  stage,
  interviewPlace,
}: {
  inboundId: string;
  stage: Stage;
  interviewPlace?: string | null;
}) {
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [current, setCurrent] = useOptimistic(stage);
  const [askInterview, setAskInterview] = useState(false);
  const [at, setAt] = useState("");
  const [place, setPlace] = useState(interviewPlace ?? "");

  const move = (next: Stage, interview?: { at: string; place: string }) =>
    startTransition(async () => {
      setCurrent(next);
      const result = await setStageAction(inboundId, next, interview);
      if (!result.ok) toast(result.message, "error");
      else {
        toast(`Étape : ${STAGE_LABELS[next]}`);
        setAskInterview(false);
      }
    });

  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-center gap-2 text-navy">
        Étape : <Chip tone={STAGE_TONES[current]}>{STAGE_LABELS[current]}</Chip>
      </p>
      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Changer d’étape"
      >
        {STAGES.filter((s) => s !== current).map((s) => (
          <button
            key={s}
            type="button"
            disabled={pending}
            onClick={() =>
              s === "interview" ? setAskInterview(true) : move(s)
            }
            className={
              s === "rejected"
                ? "inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold text-[#b3262b] hover:border-danger disabled:opacity-50"
                : "inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold text-navy hover:border-navy disabled:opacity-50"
            }
          >
            {s === "rejected" ? "Refuser" : STAGE_LABELS[s]}
          </button>
        ))}
      </div>
      {askInterview ? (
        <form
          className="flex flex-col gap-3 rounded-card border border-line bg-bg p-4"
          onSubmit={(e) => {
            e.preventDefault();
            move("interview", { at, place });
          }}
        >
          <p className="font-semibold text-navy">Proposer un entretien</p>
          <label className="flex flex-col gap-1 text-sm font-semibold text-navy">
            Date et heure (heure d’Abidjan)
            <input
              type="datetime-local"
              required
              value={at}
              onChange={(e) => setAt(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold text-navy">
            Lieu ou lien de visio
            <input
              required
              maxLength={200}
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              placeholder="Ex. Plateau, immeuble Alpha 2000, 3e étage"
              className={inputClass}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={pending}
              className="inline-flex min-h-11 items-center rounded-full bg-navy px-5 font-bold text-white disabled:opacity-50"
            >
              Proposer l’entretien
            </button>
            <button
              type="button"
              onClick={() => setAskInterview(false)}
              className="inline-flex min-h-11 items-center rounded-full px-4 font-semibold text-navy"
            >
              Annuler
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
