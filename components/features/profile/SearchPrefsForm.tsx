"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, Check, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { keepValues } from "@/lib/ui/keep-form";
import { saveSearchPrefsAction, type FormState } from "@/lib/profile/actions";
import {
  AVAILABILITY,
  EDUCATION,
  MAX_TARGET_ROLES,
  MOBILITY,
  PROFILE_CONTRACTS,
  ROLE_SUGGESTIONS,
} from "@/lib/profile/options";
import { cn } from "@/lib/ui/cn";

export type SearchPrefsInitial = {
  targetRoles: string[];
  contracts: string[];
  city: string;
  mobility: string;
  remoteOk: boolean;
  salaryMin: string;
  salaryMax: string;
  availability: string;
  availableFrom: string;
  education: string;
  yearsExperience: string;
};

/** Three short screens instead of one long page. Hidden steps stay in the form. */
const STEPS = [
  { title: "Métier", question: "Quel travail cherches-tu ?" },
  { title: "Lieu", question: "Où, et avec quel contrat ?" },
  { title: "Pour finir", question: "Quelques précisions (facultatif)" },
] as const;

/** Which step shows each field, to open the right one on an error. */
const STEP_OF: Record<string, number> = { targetRoles: 0, city: 1 };

const QUICK_ROLES = [
  "Comptable",
  "Commercial terrain",
  "Assistant(e) de direction",
  "Caissier(ère)",
  "Chauffeur-livreur",
  "Magasinier",
  "Développeur web",
  "Serveur(se)",
];

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="flex flex-col gap-3 rounded-card border border-line bg-white p-4">
      <legend className="sr-only">{title}</legend>
      <div aria-hidden="true">
        <p className="font-display text-lg font-bold text-navy">{title}</p>
        {hint ? <p className="text-sm text-muted">{hint}</p> : null}
      </div>
      {children}
    </fieldset>
  );
}

/** Pill-shaped checkbox or radio (44 px high). */
function Pill({
  type,
  name,
  value,
  checked,
  onChange,
  children,
}: {
  type: "checkbox" | "radio";
  name: string;
  value: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label
      className={cn(
        "inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 font-semibold transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-navy/15",
        checked
          ? "border-navy bg-navy text-white"
          : "border-line bg-white text-navy hover:border-navy",
      )}
    >
      <input
        type={type}
        name={name}
        value={value}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      {children}
    </label>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="text-sm font-semibold text-[#b3262b]">
      {message}
    </p>
  ) : null;
}

export function SearchPrefsForm({ initial }: { initial: SearchPrefsInitial }) {
  const toast = useToast();
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveSearchPrefsAction,
    { status: "idle" },
  );
  const [roles, setRoles] = useState(
    initial.targetRoles.length ? initial.targetRoles : [""],
  );
  const [contracts, setContracts] = useState(initial.contracts);
  const [mobility, setMobility] = useState(initial.mobility);
  const [remoteOk, setRemoteOk] = useState(initial.remoteOk);
  const [availability, setAvailability] = useState(initial.availability);
  const errors = state.status === "error" ? (state.errors ?? {}) : {};
  const [step, setStep] = useState(0);
  const last = step === STEPS.length - 1;

  // Server errors: open the first step that has one (adjusted while rendering).
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    const wrong = Object.keys(errors).map((k) => STEP_OF[k] ?? 2);
    if (wrong.length) setStep(Math.min(...wrong));
  }

  const go = (to: number) => {
    setStep(to);
    window.scrollTo({ top: 0 });
  };

  const addRole = (role: string) => {
    if (roles.includes(role)) return;
    const empty = roles.findIndex((r) => !r.trim());
    if (empty >= 0) setRoles(roles.map((r, i) => (i === empty ? role : r)));
    else if (roles.length < MAX_TARGET_ROLES) setRoles([...roles, role]);
  };

  useEffect(() => {
    if (state.status === "saved") toast(state.message ?? "Enregistré");
  }, [state, toast]);

  return (
    <form
      onSubmit={keepValues(action)}
      className="flex flex-col gap-4"
      noValidate
    >
      <ol aria-label="Étapes" className="grid grid-cols-3 gap-2">
        {STEPS.map((item, i) => (
          <li key={item.title}>
            <button
              type="button"
              onClick={() => go(i)}
              aria-current={i === step ? "step" : undefined}
              className="flex min-h-11 w-full flex-col gap-1.5 text-left"
            >
              <span
                className={cn(
                  "h-1.5 w-full rounded-full transition-colors",
                  i <= step ? "bg-mint" : "bg-line",
                )}
              />
              <span
                className={cn(
                  "flex items-center gap-1 text-sm font-bold",
                  i === step ? "text-navy" : "text-muted",
                )}
              >
                {i < step ? <Check aria-hidden="true" size={16} /> : null}
                {item.title}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <h2 className="font-display text-2xl leading-tight font-extrabold text-navy">
        {STEPS[step]!.question}
      </h2>

      <div className={cn("flex-col gap-4", step === 0 ? "flex" : "hidden")}>
        <Section
          title="Poste visé"
          hint={`Jusqu’à ${MAX_TARGET_ROLES} métiers. Le premier compte le plus.`}
        >
          <datalist id="role-suggestions">
            {ROLE_SUGGESTIONS.map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>
          {roles.map((role, i) => (
            <div key={i} className="flex items-end gap-2">
              <Input
                className="flex-1"
                name="targetRole"
                label={i === 0 ? "Poste principal" : `Autre poste ${i}`}
                list="role-suggestions"
                value={role}
                onChange={(e) =>
                  setRoles(roles.map((r, j) => (j === i ? e.target.value : r)))
                }
                placeholder="Ex. Comptable"
                maxLength={80}
                autoComplete="off"
              />
              {roles.length > 1 ? (
                <button
                  type="button"
                  aria-label={`Retirer ce poste`}
                  onClick={() => setRoles(roles.filter((_, j) => j !== i))}
                  className="grid size-12 shrink-0 place-items-center rounded-full border border-line text-navy hover:border-navy"
                >
                  <X aria-hidden="true" size={18} />
                </button>
              ) : null}
            </div>
          ))}
          {roles.length < MAX_TARGET_ROLES ? (
            <button
              type="button"
              onClick={() => setRoles([...roles, ""])}
              className="inline-flex min-h-11 items-center gap-2 self-start font-semibold text-blue"
            >
              <Plus aria-hidden="true" size={18} /> Ajouter un poste
            </button>
          ) : null}
          <FieldError message={errors.targetRoles} />
          <div>
            <p className="mb-2 text-sm font-semibold text-navy">
              Ou touche un métier
            </p>
            <div className="flex flex-wrap gap-2">
              {QUICK_ROLES.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => addRole(role)}
                  aria-pressed={roles.includes(role)}
                  className={cn(
                    "min-h-11 rounded-full border px-4 font-semibold",
                    roles.includes(role)
                      ? "border-mint bg-mint-100 text-navy"
                      : "border-line text-navy hover:border-navy",
                  )}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>
        </Section>
      </div>

      <div className={cn("flex-col gap-4", step === 1 ? "flex" : "hidden")}>
        <Section
          title="Contrats souhaités"
          hint="Coche tout ce qui t’intéresse."
        >
          <div className="flex flex-wrap gap-2">
            {PROFILE_CONTRACTS.map((c) => (
              <Pill
                key={c}
                type="checkbox"
                name="contract"
                value={c}
                checked={contracts.includes(c)}
                onChange={(on) =>
                  setContracts(
                    on ? [...contracts, c] : contracts.filter((x) => x !== c),
                  )
                }
              >
                {c}
              </Pill>
            ))}
          </div>
        </Section>

        <Section title="Où travailler">
          <Input
            name="city"
            label="Ta ville ou ta commune"
            defaultValue={initial.city}
            placeholder="Ex. Abidjan · Cocody"
            autoComplete="address-level2"
            error={errors.city}
          />
          <div role="radiogroup" aria-label="Jusqu’où tu peux aller">
            <p className="mb-2 text-sm font-semibold text-navy">
              Jusqu’où tu peux aller
            </p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(MOBILITY).map(([code, label]) => (
                <Pill
                  key={code}
                  type="radio"
                  name="mobility"
                  value={code}
                  checked={mobility === code}
                  onChange={() => setMobility(code)}
                >
                  {label}
                </Pill>
              ))}
            </div>
          </div>
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
            <span className="font-semibold text-navy">
              J’accepte le télétravail
            </span>
            <input
              type="checkbox"
              name="remoteOk"
              checked={remoteOk}
              onChange={(e) => setRemoteOk(e.target.checked)}
              className="size-6 accent-navy"
            />
          </label>
        </Section>
      </div>

      <div className={cn("flex-col gap-4", step === 2 ? "flex" : "hidden")}>
        <Section
          title="Salaire attendu"
          hint="Par mois, en FCFA. Laisse vide si tu préfères ne pas le dire."
        >
          <div className="grid grid-cols-2 gap-3">
            <Input
              name="salaryMin"
              label="Minimum"
              inputMode="numeric"
              defaultValue={initial.salaryMin}
              placeholder="150 000"
              error={errors.salaryMin}
            />
            <Input
              name="salaryMax"
              label="Maximum"
              inputMode="numeric"
              defaultValue={initial.salaryMax}
              placeholder="250 000"
              error={errors.salaryMax}
            />
          </div>
        </Section>

        <Section title="Disponibilité">
          <div
            role="radiogroup"
            aria-label="Disponibilité"
            className="flex flex-wrap gap-2"
          >
            {Object.entries(AVAILABILITY).map(([code, label]) => (
              <Pill
                key={code}
                type="radio"
                name="availability"
                value={code}
                checked={availability === code}
                onChange={() => setAvailability(code)}
              >
                {label}
              </Pill>
            ))}
          </div>
          {availability === "date" ? (
            <Input
              type="date"
              name="availableFrom"
              label="Disponible à partir du"
              defaultValue={initial.availableFrom}
              error={errors.availableFrom}
            />
          ) : null}
        </Section>

        <Section title="Études et expérience">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="education"
              className="text-sm font-semibold text-navy"
            >
              Niveau d’études
            </label>
            <select
              id="education"
              name="education"
              defaultValue={initial.education}
              className="min-h-12 rounded-field border border-line bg-white px-4 text-base text-navy focus:border-navy focus:ring-4 focus:ring-navy/10 focus:outline-none"
            >
              <option value="">Choisir</option>
              {Object.entries(EDUCATION).map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <Input
            name="yearsExperience"
            label="Années d’expérience"
            type="number"
            inputMode="numeric"
            min={0}
            max={60}
            defaultValue={initial.yearsExperience}
            error={errors.yearsExperience}
          />
        </Section>
      </div>

      {state.status === "error" && state.message ? (
        <p role="alert" className="text-center font-semibold text-[#b3262b]">
          {state.message}
        </p>
      ) : null}

      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-4 border-t border-line bg-bg/95 px-4 pt-3 pb-3 backdrop-blur lg:bottom-0">
        <div className="flex items-center gap-2">
          {step > 0 ? (
            <Button
              variant="secondary"
              onClick={() => go(step - 1)}
              aria-label="Étape précédente"
            >
              <ArrowLeft aria-hidden="true" size={18} />
            </Button>
          ) : null}
          {/* Distinct keys: « Continuer » must never turn into a submit button
              under the finger. */}
          {last ? (
            <Button
              key="save"
              type="submit"
              className="flex-1"
              disabled={pending}
            >
              {pending ? "Enregistrement…" : "Enregistrer ma recherche"}
            </Button>
          ) : (
            <Button key="next" className="flex-1" onClick={() => go(step + 1)}>
              Continuer
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}
