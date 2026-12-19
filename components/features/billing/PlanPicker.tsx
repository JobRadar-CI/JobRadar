"use client";

import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  joinWaitlistAction,
  startCheckoutAction,
} from "@/lib/payments/actions";
import { fcfa, type PlanOffer } from "@/lib/payments/billing";
import { OPERATORS, type Operator } from "@/lib/payments/types";
import { cn } from "@/lib/ui/cn";

/** Neutral operator marks: coloured initials, no official logo (docs/MODULES_A_CONSTRUIRE.md). */
const OPERATOR_STYLE: Record<
  Operator,
  { initials: string; className: string }
> = {
  wave: { initials: "W", className: "bg-[#1DA1F2] text-navy" },
  orange: { initials: "OM", className: "bg-[#FF7900] text-navy" },
  mtn: { initials: "M", className: "bg-[#FFCB05] text-navy" },
  moov: { initials: "MV", className: "bg-[#0061A8] text-white" },
};

export type PickerMode = "pay" | "waitlist";

/**
 * Pass and operator choice (maquette 13). Native radios: works without JavaScript too.
 * "pay" starts a payment; "waitlist" (production before a provider is wired) records
 * the interest instead.
 */
export function PlanPicker({
  offers,
  initialPlan,
  mode,
  depuis,
  defaultPhone = "",
}: {
  offers: PlanOffer[];
  initialPlan: string | null;
  mode: PickerMode;
  depuis: string;
  /** Mobile Money number to charge, prefilled from the profile (local format). */
  defaultPhone?: string;
}) {
  const paid = offers.filter((o) => o.amountFcfa > 0);
  const [plan, setPlan] = useState(
    paid.find((o) => o.code === initialPlan)?.code ?? paid[0]?.code,
  );
  const [operator, setOperator] = useState<Operator>("wave");
  const chosen = paid.find((o) => o.code === plan);
  if (!paid.length) return null;

  return (
    <form
      id="choisir"
      action={mode === "pay" ? startCheckoutAction : joinWaitlistAction}
      className="flex scroll-mt-4 flex-col gap-4"
    >
      <input type="hidden" name="depuis" value={depuis} />
      <fieldset className="flex flex-col gap-4">
        <legend className="sr-only">Choisis ton pass</legend>
        {paid.map((o) => {
          const selected = plan === o.code;
          return (
            <div
              key={o.code}
              className={cn(
                "relative rounded-card border-2 bg-white transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue",
                selected ? "border-navy" : "border-line",
              )}
            >
              {o.highlight ? (
                <span className="absolute -top-3 left-4 rounded-full bg-mint px-3 py-0.5 text-sm font-bold text-navy">
                  Le plus choisi
                </span>
              ) : null}
              <label className="flex cursor-pointer items-center gap-3 p-4 pt-5">
                <input
                  type="radio"
                  name="plan"
                  value={o.code}
                  checked={selected}
                  onChange={() => setPlan(o.code)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full border-2",
                    selected ? "border-navy bg-navy text-white" : "border-line",
                  )}
                >
                  {selected ? <Check size={14} strokeWidth={3} /> : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-bold text-navy">
                    {o.name}
                  </span>
                  {o.tagline ? (
                    <span className="block text-sm text-muted">
                      {o.tagline}
                    </span>
                  ) : null}
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-display text-[28px] leading-none font-extrabold text-navy tabular-nums">
                    {fcfa(o.amountFcfa)}
                  </span>
                  <span className="text-sm font-bold text-navy">
                    FCFA
                    {o.durationDays ? (
                      <span className="font-normal text-muted">
                        {" "}
                        / {o.durationDays} j
                      </span>
                    ) : null}
                  </span>
                </span>
              </label>
              {o.features.length ? (
                <details className="group border-t border-line px-4">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-semibold text-blue">
                    Ce qui est inclus
                    <ChevronDown
                      aria-hidden="true"
                      size={18}
                      className="transition-transform duration-150 group-open:rotate-180"
                    />
                  </summary>
                  <ul className="flex flex-col gap-1.5 pb-4 text-navy">
                    {o.features.map((f) => (
                      <li key={f.label} className="flex items-start gap-2">
                        <Check
                          aria-hidden="true"
                          size={18}
                          className="mt-0.5 shrink-0 text-mint-600"
                        />
                        <span>
                          {f.label}
                          {f.value !== "oui" ? (
                            <span className="text-muted"> : {f.value}</span>
                          ) : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </div>
          );
        })}
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-bold text-navy">Payer avec</legend>
        <div className="grid grid-cols-4 gap-2">
          {OPERATORS.map((op) => {
            const style = OPERATOR_STYLE[op.id];
            const selected = operator === op.id;
            return (
              <label
                key={op.id}
                className={cn(
                  "flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[14px] border-2 bg-white px-1 text-sm font-bold text-navy transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue",
                  selected ? "border-navy" : "border-line hover:border-muted",
                )}
              >
                <input
                  type="radio"
                  name="operator"
                  value={op.id}
                  checked={selected}
                  onChange={() => setOperator(op.id)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid size-9 place-items-center rounded-full text-xs font-extrabold",
                    style.className,
                  )}
                >
                  {style.initials}
                </span>
                {op.label}
              </label>
            );
          })}
        </div>
      </fieldset>

      {mode === "pay" ? (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="pay-phone" className="font-bold text-navy">
            Ton numéro Mobile Money
          </label>
          <input
            id="pay-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            required
            defaultValue={defaultPhone}
            placeholder="07 08 12 34 56"
            pattern="[0-9 +]{10,17}"
            aria-describedby="pay-phone-help"
            className="min-h-11 rounded-[14px] border border-line bg-white px-4 text-base text-navy placeholder:text-muted focus:border-navy focus:outline-none focus-visible:ring-2 focus-visible:ring-blue"
          />
          <p id="pay-phone-help" className="text-sm text-muted">
            Le numéro qui va payer. Tu confirmes ensuite sur la page de paiement
            sécurisée.
          </p>
        </div>
      ) : null}

      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-4 border-t border-line bg-bg/95 px-4 pt-3 pb-3 backdrop-blur lg:bottom-0">
        <SubmitButton
          pendingLabel={
            mode === "pay" ? "Ouverture du paiement…" : "Enregistrement…"
          }
          className="w-full"
        >
          {mode === "pay"
            ? chosen
              ? `Payer ${fcfa(chosen.amountFcfa)} FCFA`
              : "Payer"
            : "Me prévenir à l’ouverture"}
        </SubmitButton>
        <p className="mt-2 text-center text-sm text-muted">
          {mode === "pay"
            ? "Sans abonnement : rien n’est prélevé automatiquement."
            : "Le paiement Mobile Money ouvre bientôt : on te prévient dès que c’est possible."}
        </p>
      </div>
    </form>
  );
}
