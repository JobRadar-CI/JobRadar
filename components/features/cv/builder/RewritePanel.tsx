"use client";

import { useState, useTransition } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { suggestRewriteAction } from "@/lib/cv/ai-actions";
import { applySuggestions, type Suggestion } from "@/lib/cv/ai-rewrite";
import type { CvProfile } from "@/lib/cv/schema";

const LABEL = { headline: "Titre du CV", summary: "Profil" } as const;

/** « Rédiger avec Radar »: proposals shown before and after, kept only if ticked. */
export function RewritePanel({
  profile,
  onApply,
}: {
  profile: CvProfile;
  onApply: (next: CvProfile) => void;
}) {
  const [target, setTarget] = useState("");
  const [items, setItems] = useState<Suggestion[] | null>(null);
  const [kept, setKept] = useState<boolean[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const ask = () =>
    start(async () => {
      setMessage(null);
      const result = await suggestRewriteAction(
        JSON.stringify(profile),
        target,
      );
      if (result.status === "error") return setMessage(result.message);
      if (!result.suggestions.length)
        return setMessage("Ton CV est déjà bien écrit : rien à changer.");
      setItems(result.suggestions);
      setKept(result.suggestions.map(() => true));
    });

  return (
    <Card tone="tip">
      <h2 className="flex items-center gap-2 font-display font-bold text-navy">
        <Sparkles aria-hidden="true" size={20} />
        Rédiger avec Radar
      </h2>
      {items ? (
        <div className="mt-3 flex flex-col gap-3">
          <p className="text-navy">
            Vérifie chaque proposition. Ne garde que ce qui est vrai.
          </p>
          {items.map((s, i) => (
            <label
              key={i}
              className="flex gap-3 rounded-field border border-line bg-white p-3"
            >
              <input
                type="checkbox"
                className="mt-1 size-5 shrink-0"
                checked={kept[i] ?? false}
                onChange={(e) =>
                  setKept((k) =>
                    k.map((v, j) => (j === i ? e.target.checked : v)),
                  )
                }
              />
              <span className="flex min-w-0 flex-col gap-1">
                <span className="font-bold text-navy">
                  {s.kind === "bullets" ? s.title : LABEL[s.kind]}
                </span>
                <span className="text-sm whitespace-pre-line text-muted line-through">
                  {s.kind === "bullets" ? s.before.join("\n") : s.before}
                </span>
                <span className="whitespace-pre-line text-navy">
                  {s.kind === "bullets" ? s.after.join("\n") : s.after}
                </span>
              </span>
            </label>
          ))}
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              disabled={!kept.some(Boolean)}
              onClick={() => {
                onApply(
                  applySuggestions(
                    profile,
                    items.filter((_, i) => kept[i]),
                  ),
                );
                setItems(null);
              }}
            >
              Appliquer à mon CV
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setItems(null)}
            >
              Ne rien changer
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex flex-col gap-3">
          <p className="text-navy">
            Radar reformule ton titre, ton profil et tes tâches, sans rien
            inventer. Tu valides avant tout changement.
          </p>
          <Input
            label="Poste visé (facultatif)"
            value={target}
            maxLength={200}
            onChange={(e) => setTarget(e.target.value)}
          />
          <Button type="button" onClick={ask} disabled={pending}>
            {pending ? "Radar écrit…" : "Proposer une rédaction"}
          </Button>
        </div>
      )}
      {message ? (
        <p role="status" className="mt-2 font-semibold text-navy">
          {message}
        </p>
      ) : null}
    </Card>
  );
}
