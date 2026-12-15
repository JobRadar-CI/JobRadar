"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Check, ChevronDown, Lightbulb } from "lucide-react";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { reviewAnswer, type FeedbackState } from "@/lib/interview/actions";
import type { InterviewQuestion } from "@/lib/interview/questions";
import { passHref } from "@/lib/payments/paywall";

/** One question: what the recruiter checks, a tip, and a practice answer to review. */
export function QuestionCard({ question }: { question: InterviewQuestion }) {
  const [practice, setPractice] = useState(false);
  const [state, review] = useActionState<FeedbackState, FormData>(
    reviewAnswer,
    {
      status: "idle",
    },
  );
  const answerId = `reponse-${question.id}`;
  return (
    <li>
      <details className="group rounded-card border border-line bg-white">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 font-semibold text-navy [&::-webkit-details-marker]:hidden">
          <span className="flex-1">{question.question}</span>
          <ChevronDown
            aria-hidden="true"
            size={20}
            className="shrink-0 text-muted transition-transform duration-200 group-open:rotate-180"
          />
        </summary>
        <div className="flex flex-col gap-3 px-4 pb-4">
          <p className="text-navy">
            <span className="font-semibold">
              Ce que le recruteur veut savoir :{" "}
            </span>
            {question.why}
          </p>
          <p className="flex gap-2 rounded-card border border-mint-200 bg-mint-100 p-3 text-navy">
            <Lightbulb
              aria-hidden="true"
              size={20}
              className="mt-0.5 shrink-0 text-mint-600"
            />
            <span>{question.tip}</span>
          </p>
          {practice ? (
            <form action={review} className="flex flex-col gap-2">
              <input type="hidden" name="questionId" value={question.id} />
              <label
                htmlFor={answerId}
                className="text-sm font-semibold text-navy"
              >
                Ta réponse
              </label>
              <textarea
                id={answerId}
                name="answer"
                rows={5}
                maxLength={2000}
                required
                placeholder="Écris comme si tu parlais au recruteur…"
                className="w-full rounded-field border border-line bg-white p-3 text-base text-navy focus:border-navy focus:ring-4 focus:ring-navy/10 focus:outline-none"
              />
              <SubmitButton pendingLabel="Radar relit…" className="self-start">
                Avoir l’avis de Radar
              </SubmitButton>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setPractice(true)}
              className="inline-flex min-h-11 items-center self-start rounded-full border border-navy bg-white px-4 font-semibold text-navy"
            >
              M’entraîner sur cette question
            </button>
          )}
          {state.status === "error" ? (
            <div
              role="alert"
              className="flex flex-col items-start gap-2 text-danger"
            >
              <p>{state.message}</p>
              {state.upgrade ? (
                <Link
                  href={passHref("entretien", "/candidatures/entretien")}
                  className="inline-flex min-h-11 items-center rounded-full bg-navy px-4 font-semibold text-white"
                >
                  Voir les pass
                </Link>
              ) : null}
            </div>
          ) : null}
          {state.status === "ok" ? (
            <div
              role="status"
              className="flex flex-col gap-2 rounded-card bg-bg p-3 text-navy"
            >
              <p className="font-semibold">L’avis de Radar</p>
              {state.feedback.strengths.length ? (
                <ul className="flex flex-col gap-1">
                  {state.feedback.strengths.map((t) => (
                    <li key={t} className="flex gap-2">
                      <Check
                        aria-hidden="true"
                        size={18}
                        className="mt-0.5 shrink-0 text-mint-600"
                      />
                      {t}
                    </li>
                  ))}
                </ul>
              ) : null}
              {state.feedback.improvements.length ? (
                <>
                  <p className="font-semibold">À améliorer</p>
                  <ul className="flex list-disc flex-col gap-1 pl-5">
                    {state.feedback.improvements.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </>
              ) : null}
              {state.remaining !== null ? (
                <p className="text-sm text-muted">
                  Encore {state.remaining} avis ce mois.
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </details>
    </li>
  );
}
