"use client";

import { useState } from "react";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { startCheckoutAction } from "@/lib/payments/actions";
import { planSummary, type PlanOffer } from "@/lib/payments/billing";
import { OPERATORS, type Operator } from "@/lib/payments/types";
import { cn } from "@/lib/ui/cn";

const fcfa = (n: number) => n.toLocaleString("fr-FR").replace(/\s/g, " ");

/** Plan and operator choice (maquette 13). Native radios: works without JavaScript too. */
export function PlanPicker({
  offers,
  current,
  popular = "month",
}: {
  offers: PlanOffer[];
  current: string;
  popular?: string;
}) {
  const paid = offers.filter((o) => o.amountFcfa > 0);
  const free = offers.find((o) => o.code === "free");
  const [plan, setPlan] = useState(
    paid.find((o) => o.code === popular)?.code ?? paid[0]?.code,
  );
  const [operator, setOperator] = useState<Operator>("wave");
  const chosen = paid.find((o) => o.code === plan);

  return (
    <form action={startCheckoutAction} className="flex flex-col gap-3">
      {free ? (
        <div className="flex items-center justify-between gap-3 rounded-card border border-line bg-white p-4">
          <div>
            <p className="font-display text-lg font-bold text-navy">
              {free.name}
            </p>
            <p className="text-sm text-muted">{planSummary(free)}</p>
          </div>
          {current === "free" ? (
            <span className="rounded-full border border-line px-3 py-1 text-sm font-semibold text-navy">
              Actuel
            </span>
          ) : null}
        </div>
      ) : null}

      <fieldset className="flex flex-col gap-3">
        <legend className="sr-only">Choisis ton pass</legend>
        {paid.map((o) => (
          <label
            key={o.code}
            className={cn(
              "relative flex cursor-pointer items-center justify-between gap-3 rounded-card border-2 bg-white p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue",
              plan === o.code
                ? "border-navy"
                : "border-line hover:border-muted",
            )}
          >
            <input
              type="radio"
              name="plan"
              value={o.code}
              checked={plan === o.code}
              onChange={() => setPlan(o.code)}
              className="sr-only"
            />
            {o.code === popular ? (
              <span className="absolute -top-3 left-4 rounded-full bg-mint px-3 py-0.5 text-sm font-bold text-navy">
                Le plus choisi
              </span>
            ) : null}
            <span>
              <span className="block font-display text-lg font-bold text-navy">
                {o.name}
              </span>
              <span className="block text-sm text-muted">{planSummary(o)}</span>
            </span>
            <span className="shrink-0 font-display text-3xl font-extrabold text-navy tabular-nums">
              {fcfa(o.amountFcfa)}
              <span className="ml-1 text-sm font-bold">FCFA</span>
            </span>
          </label>
        ))}
      </fieldset>

      <fieldset className="mt-2">
        <legend className="mb-2 font-bold text-navy">Payer avec</legend>
        <div className="grid grid-cols-4 gap-2">
          {OPERATORS.map((op) => (
            <label
              key={op.id}
              className={cn(
                "grid min-h-14 cursor-pointer place-items-center rounded-[14px] border-2 bg-white text-sm font-bold text-navy transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue",
                operator === op.id
                  ? "border-navy"
                  : "border-line hover:border-muted",
              )}
            >
              <input
                type="radio"
                name="operator"
                value={op.id}
                checked={operator === op.id}
                onChange={() => setOperator(op.id)}
                className="sr-only"
              />
              {op.label}
            </label>
          ))}
        </div>
      </fieldset>

      <SubmitButton
        pendingLabel="Ouverture du paiement…"
        className="mt-4 w-full"
      >
        {chosen ? `Payer ${fcfa(chosen.amountFcfa)} FCFA` : "Payer"}
      </SubmitButton>
      <p className="text-center text-sm text-muted">
        Sans abonnement : rien n’est prélevé automatiquement.
      </p>
    </form>
  );
}
