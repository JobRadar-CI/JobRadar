"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { Fragment, useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { RadarMark } from "@/components/ui/Logo";
import { useToast } from "@/components/ui/Toast";
import { saveAnswer } from "@/lib/cv/actions";
import type { CvAnswers, CvQuestion } from "@/lib/cv/schema";
import { cn } from "@/lib/ui/cn";

/** Renders "**Lagune Logistique**" in bold, everything else as plain text (no HTML). */
function RichText({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\*\*(.+?)\*\*/g)
        .map((part, i) =>
          i % 2 ? (
            <strong key={i}>{part}</strong>
          ) : (
            <Fragment key={i}>{part}</Fragment>
          ),
        )}
    </>
  );
}

/** One question at a time (maquette 5): quick replies or free text, answers saved as you go. */
export function QuestionFlow({
  cvId,
  questions,
  initialAnswers,
  startId,
  doneHref = "/onboarding/cv-refait",
}: {
  cvId: string;
  questions: CvQuestion[];
  initialAnswers: CvAnswers;
  /** Opens this question first (from "Améliorer encore"). */
  startId?: string;
  doneHref?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const asked = startId ? questions.findIndex((q) => q.id === startId) : -1;
  const firstOpen =
    asked !== -1 ? asked : questions.findIndex((q) => !initialAnswers[q.id]);
  const [index, setIndex] = useState(firstOpen === -1 ? 0 : firstOpen);
  const [answers, setAnswers] = useState<CvAnswers>(initialAnswers);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const question = questions[index]!;
  const total = questions.length;
  const current = answers[question.id] ?? "";
  const isQuick = question.quickReplies.includes(current);

  const go = (next: number) => {
    setError(null);
    if (next >= total) {
      toast("Réponses enregistrées");
      router.push(doneHref);
    } else setIndex(next);
  };

  const submit = (answer: string) => {
    startTransition(async () => {
      const result = await saveAnswer({
        cvId,
        questionId: question.id,
        answer,
      });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      go(index + 1);
    });
  };

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-[env(safe-area-inset-top)] z-20 grid grid-cols-[64px_1fr_64px] items-center border-b border-line bg-white px-2 py-1">
        <Link
          href="/onboarding/analyse"
          aria-label="Quitter les questions"
          className="grid size-11 place-items-center rounded-full text-navy hover:bg-bg"
        >
          <X aria-hidden="true" size={22} />
        </Link>
        <h1 className="text-center font-display text-lg font-bold text-navy">
          Question {index + 1} sur {total}
        </h1>
        <button
          type="button"
          onClick={() => go(index + 1)}
          disabled={pending}
          className="min-h-11 font-bold text-muted hover:text-navy"
        >
          Passer
        </button>
      </header>

      <div className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-6">
        <div
          role="progressbar"
          aria-label="Progression des questions"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={index + 1}
          className="flex gap-1.5"
        >
          {questions.map((q, i) => (
            <span
              key={q.id}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors duration-200 ease-soft",
                i <= index ? "bg-navy" : "bg-line",
              )}
            />
          ))}
        </div>

        <div key={question.id} className="flex animate-rise items-start gap-3">
          <RadarMark size={36} className="shrink-0" />
          <p className="rounded-card rounded-tl-md border border-line bg-white px-4 py-3 text-navy">
            <RichText text={question.text} />
          </p>
        </div>

        {question.quickReplies.length ? (
          <fieldset className="flex flex-col gap-2.5">
            <legend className="mb-2 text-sm text-muted">
              Réponses rapides
            </legend>
            {question.quickReplies.map((reply) => {
              const selected = current === reply;
              return (
                <button
                  key={reply}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    setAnswers({ ...answers, [question.id]: reply })
                  }
                  className={cn(
                    "min-h-12 rounded-full border-2 px-5 text-left font-bold transition-[background-color,color,transform] duration-150 ease-soft active:scale-[0.98]",
                    selected
                      ? "border-navy bg-navy text-white"
                      : "border-navy bg-white text-navy",
                  )}
                >
                  {reply}
                </button>
              );
            })}
          </fieldset>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`answer-${question.id}`}
            className="text-sm font-semibold text-navy"
          >
            {question.quickReplies.length
              ? "Ou précise avec tes mots"
              : "Ta réponse"}
          </label>
          <textarea
            id={`answer-${question.id}`}
            rows={2}
            maxLength={600}
            value={isQuick ? "" : current}
            onChange={(e) =>
              setAnswers({ ...answers, [question.id]: e.target.value })
            }
            placeholder={question.placeholder}
            className="min-h-14 resize-none rounded-field border border-line bg-white px-4 py-3 text-base text-navy placeholder:text-muted focus:border-navy focus:ring-4 focus:ring-navy/10 focus:outline-none"
          />
        </div>

        <p className="rounded-card border border-mint-200 bg-mint-100 px-4 py-3 text-sm text-navy">
          <strong>Pourquoi je demande ?</strong> {question.why}
        </p>

        {error ? (
          <p
            role="alert"
            className="rounded-field bg-danger-50 px-4 py-3 text-sm font-semibold text-[#b3262b]"
          >
            {error}
          </p>
        ) : null}

        <div className="mt-auto flex gap-3 pt-2">
          {index > 0 ? (
            <Button
              variant="secondary"
              onClick={() => go(index - 1)}
              disabled={pending}
            >
              Retour
            </Button>
          ) : null}
          <Button
            className="flex-1"
            onClick={() => submit(current)}
            disabled={pending || !current.trim()}
          >
            {pending
              ? "Enregistrement…"
              : index + 1 === total
                ? "Terminer"
                : "Suivant"}
          </Button>
        </div>
      </div>
    </div>
  );
}
