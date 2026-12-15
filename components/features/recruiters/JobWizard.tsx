"use client";

import { useActionState, useMemo, useState } from "react";
import { AlertTriangle, MapPin, Plus, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import { Stepper } from "@/components/ui/Stepper";
import { detectSkills, enrichByRules, SCAM_SIGNALS } from "@/lib/jobs/enrich";
import { CONTRACT_TYPES } from "@/lib/jobs/types";
import { saveJob, type JobFormState } from "@/lib/recruiters/job-actions";
import {
  APPLY_MODES,
  FEES_MESSAGE,
  JOB_STEPS,
  jobStepSchemas,
  jobText,
  MAX_DEADLINE_DAYS,
  MAX_QUESTIONS,
  MAX_SKILLS,
  WORK_MODES,
  type JobStep,
} from "@/lib/recruiters/jobs-schema";
import { cn } from "@/lib/ui/cn";
import { isoDay, type JobValues } from "@/lib/recruiters/job-values";
import { SelectField, TextareaField } from "./fields";

const CONTRACTS = CONTRACT_TYPES.map((c) => ({ value: c, label: c }));
const MODES = Object.entries(WORK_MODES).map(([value, label]) => ({
  value,
  label,
}));
const money = (n: string) =>
  n ? `${Number(n.replace(/[\s.]/g, "")).toLocaleString("fr-FR")} FCFA` : "";

/** M5 · Offer wizard in 4 steps: post, details, applications, preview. */
export function JobWizard({
  jobId,
  initial,
  companyName,
  published,
}: {
  jobId?: string;
  initial: JobValues;
  companyName: string;
  published?: boolean;
}) {
  const [state, action, pending] = useActionState<JobFormState, FormData>(
    saveJob,
    { status: "idle" },
  );
  const [v, setV] = useState(initial);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [skillDraft, setSkillDraft] = useState("");
  const [shownState, setShownState] = useState(state);

  // A server error sends the user back to the step concerned.
  if (state !== shownState) {
    setShownState(state);
    if (state.status === "error") {
      const i = JOB_STEPS.findIndex((s) => s.key === state.step);
      if (i >= 0) setStep(i);
      if (state.field) setErrors({ [state.field]: state.message });
    }
  }

  const set = <K extends keyof JobValues>(key: K, value: JobValues[K]) => {
    setV((s) => ({ ...s, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: "" } : e));
  };
  const text = (key: keyof JobValues) => ({
    name: key,
    value: v[key] as string,
    onChange: (e: { target: { value: string } }) =>
      set(key, e.target.value as never),
    error: errors[key] || undefined,
  });

  const fields = {
    ...v,
    skills: v.skills.join("\n"),
    questions: v.questions.filter((q) => q.trim()).join("\n"),
  };
  const check = (key: JobStep) => {
    const r = jobStepSchemas[key].safeParse(fields);
    if (r.success) return true;
    const next: Record<string, string> = {};
    for (const issue of r.error.issues) {
      const k = String(issue.path[0] ?? "");
      if (!next[k]) next[k] = issue.message;
    }
    setErrors(next);
    return false;
  };
  const go = (to: number) => {
    const current = JOB_STEPS[step]!.key;
    if (to > step && current !== "apercu" && !check(current)) return;
    setStep(to);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const body = jobText({
    title: v.title,
    description: v.description,
    missions: v.missions || null,
    requirements: v.requirements || null,
  });
  const suggestions = useMemo(
    () =>
      detectSkills(`${v.title}\n${body}`)
        .filter((s) => !v.skills.includes(s))
        .slice(0, 8),
    [v.title, body, v.skills],
  );
  const review = useMemo(
    () =>
      enrichByRules({
        externalId: "preview",
        title: v.title,
        company: companyName,
        city: v.city || null,
        country: "CI",
        contractType: null,
        salaryMin: Number(v.salaryMin) || null,
        salaryMax: Number(v.salaryMax) || null,
        currency: "XOF",
        description: [body, ...v.questions].join("\n"),
        skills: [],
        applyUrl: v.applyUrl || null,
        publishedAt: new Date(),
        expiresAt: new Date(),
      }),
    [
      v.title,
      companyName,
      v.city,
      v.salaryMin,
      v.salaryMax,
      body,
      v.questions,
      v.applyUrl,
    ],
  );
  const asksFees = review.scamSignals.includes(SCAM_SIGNALS.fees);
  const otherSignals = review.scamSignals.filter(
    (s) => s !== SCAM_SIGNALS.fees,
  );

  const addSkill = (s: string) => {
    const skill = s.trim().slice(0, 60);
    if (!skill || v.skills.includes(skill) || v.skills.length >= MAX_SKILLS)
      return;
    set("skills", [...v.skills, skill]);
    setSkillDraft("");
  };
  const today = new Date();
  const current = JOB_STEPS[step]!.key;

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {jobId ? <input type="hidden" name="jobId" value={jobId} /> : null}
      {Object.entries(fields).map(([k, val]) => (
        <input key={k} type="hidden" name={k} value={val as string} />
      ))}

      <div className="flex flex-col gap-2">
        <Stepper total={JOB_STEPS.length} current={step + 1} />
        <p className="text-sm font-semibold text-muted">
          Étape {step + 1} sur {JOB_STEPS.length} · {JOB_STEPS[step]!.label}
        </p>
      </div>

      {current === "poste" ? (
        <Card className="flex flex-col gap-4 p-5">
          <Input
            label="Intitulé du poste"
            placeholder="Ex. Magasinier, Comptable confirmé"
            {...text("title")}
          />
          <SelectField
            label="Type de contrat"
            placeholder="Choisis un contrat"
            options={CONTRACTS}
            {...text("contractType")}
          />
          <Input
            label="Ville"
            placeholder="Abidjan"
            autoComplete="address-level2"
            {...text("city")}
          />
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-semibold text-navy">
              Lieu de travail
            </legend>
            <div className="flex flex-wrap gap-2">
              {MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  aria-pressed={v.workMode === m.value}
                  onClick={() => set("workMode", m.value)}
                  className={cn(
                    "min-h-11 rounded-full border px-4 font-semibold",
                    v.workMode === m.value
                      ? "border-navy bg-navy text-white"
                      : "border-line bg-white text-navy",
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </fieldset>
        </Card>
      ) : null}

      {current === "details" ? (
        <Card className="flex flex-col gap-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Salaire minimum (FCFA / mois)"
              inputMode="numeric"
              placeholder="150 000"
              {...text("salaryMin")}
            />
            <Input
              label="Salaire maximum (FCFA / mois)"
              inputMode="numeric"
              placeholder="200 000"
              {...text("salaryMax")}
            />
          </div>
          {!v.salaryMin && !v.salaryMax ? (
            <p className="rounded-field bg-warn-50 px-4 py-3 text-sm text-navy">
              Salaire non précisé : c’est permis, mais les offres avec une
              fourchette reçoivent plus de candidatures.
            </p>
          ) : null}
          <TextareaField
            label="Description du poste"
            placeholder="L’entreprise, le poste, l’équipe, les horaires…"
            maxLength={5000}
            hint={`${v.description.trim().length} caractères (50 au moins)`}
            {...text("description")}
          />
          <TextareaField
            label="Missions (facultatif)"
            placeholder={
              "Une mission par ligne\nRéception des marchandises\nInventaires mensuels"
            }
            maxLength={3000}
            {...text("missions")}
          />
          <TextareaField
            label="Profil recherché (facultatif)"
            placeholder="Diplôme, années d’expérience, qualités…"
            maxLength={3000}
            {...text("requirements")}
          />
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-navy">
              Compétences clés ({v.skills.length}/{MAX_SKILLS})
            </p>
            {v.skills.length ? (
              <ul className="flex flex-wrap gap-2">
                {v.skills.map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() =>
                        set(
                          "skills",
                          v.skills.filter((x) => x !== s),
                        )
                      }
                      className="inline-flex min-h-11 items-center gap-1 rounded-full bg-navy px-4 text-sm font-semibold text-white"
                      aria-label={`Retirer ${s}`}
                    >
                      {s} <X aria-hidden="true" className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {suggestions.length ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-muted">Suggestions :</span>
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => addSkill(s)}
                    className="inline-flex min-h-11 items-center gap-1 rounded-full border border-mint-200 bg-mint-100 px-3 text-sm font-semibold text-mint-700"
                  >
                    <Plus aria-hidden="true" className="size-4" /> {s}
                  </button>
                ))}
              </div>
            ) : null}
            <div className="flex gap-2">
              <input
                value={skillDraft}
                onChange={(e) => setSkillDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSkill(skillDraft);
                  }
                }}
                aria-label="Ajouter une compétence"
                placeholder="Ajouter une compétence"
                maxLength={60}
                className="min-h-12 min-w-0 flex-1 rounded-field border border-line bg-white px-4 text-base text-navy focus:border-navy focus:ring-4 focus:ring-navy/10 focus:outline-none"
              />
              <Button
                type="button"
                variant="secondary"
                size="compact"
                onClick={() => addSkill(skillDraft)}
              >
                Ajouter
              </Button>
            </div>
          </div>
        </Card>
      ) : null}

      {current === "candidature" ? (
        <Card className="flex flex-col gap-4 p-5">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-semibold text-navy">
              Comment recevoir les candidatures ?
            </legend>
            {Object.entries(APPLY_MODES).map(([value, label]) => (
              <label
                key={value}
                className={cn(
                  "flex min-h-12 cursor-pointer items-center gap-3 rounded-field border px-4",
                  v.applyMode === value
                    ? "border-navy bg-bg"
                    : "border-line bg-white",
                )}
              >
                <input
                  type="radio"
                  name="applyModeChoice"
                  checked={v.applyMode === value}
                  onChange={() => set("applyMode", value)}
                  className="size-5 accent-navy"
                />
                <span className="font-semibold text-navy">{label}</span>
              </label>
            ))}
            {v.applyMode === "jobradar" ? (
              <p className="text-sm text-muted">
                Les candidats t’envoient leur CV refait et leur lettre ; tu les
                retrouves triés par correspondance.
              </p>
            ) : null}
          </fieldset>
          {v.applyMode === "email" ? (
            <Input
              label="Adresse de réception"
              type="email"
              inputMode="email"
              placeholder="rh@entreprise.ci"
              {...text("applyEmail")}
            />
          ) : null}
          {v.applyMode === "link" ? (
            <Input
              label="Lien de candidature"
              inputMode="url"
              placeholder="https://…"
              {...text("applyUrl")}
            />
          ) : null}
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-navy">
              Questions aux candidats (facultatif, {MAX_QUESTIONS} au plus)
            </p>
            {v.questions.map((q, i) => (
              <div key={i} className="flex gap-2">
                <input
                  value={q}
                  maxLength={200}
                  aria-label={`Question ${i + 1}`}
                  onChange={(e) =>
                    set(
                      "questions",
                      v.questions.map((x, j) => (j === i ? e.target.value : x)),
                    )
                  }
                  className="min-h-12 min-w-0 flex-1 rounded-field border border-line bg-white px-4 text-base text-navy focus:border-navy focus:ring-4 focus:ring-navy/10 focus:outline-none"
                />
                <button
                  type="button"
                  aria-label={`Retirer la question ${i + 1}`}
                  onClick={() =>
                    set(
                      "questions",
                      v.questions.filter((_, j) => j !== i),
                    )
                  }
                  className="grid size-12 shrink-0 place-items-center rounded-full text-muted hover:bg-bg"
                >
                  <X aria-hidden="true" className="size-5" />
                </button>
              </div>
            ))}
            {errors.questions ? (
              <p className="text-sm font-semibold text-[#b3262b]">
                {errors.questions}
              </p>
            ) : null}
            {v.questions.length < MAX_QUESTIONS ? (
              <Button
                type="button"
                variant="ghost"
                className="self-start"
                onClick={() => set("questions", [...v.questions, ""])}
              >
                <Plus aria-hidden="true" className="size-5" /> Ajouter une
                question
              </Button>
            ) : null}
          </div>
          <Input
            label="Date limite de candidature"
            type="date"
            min={isoDay(new Date(today.getTime() + 86_400_000))}
            max={isoDay(
              new Date(today.getTime() + MAX_DEADLINE_DAYS * 86_400_000),
            )}
            {...text("deadline")}
          />
        </Card>
      ) : null}

      {current === "apercu" ? (
        <div className="flex flex-col gap-4">
          {asksFees ? (
            <Card
              role="alert"
              className="flex gap-3 border-danger/40 bg-danger-50"
            >
              <AlertTriangle
                aria-hidden="true"
                className="mt-0.5 size-6 shrink-0 text-[#b3262b]"
              />
              <p className="text-[#7a1a1e]">{FEES_MESSAGE}</p>
            </Card>
          ) : (
            <Card tone="tip" className="flex gap-3">
              <ShieldCheck
                aria-hidden="true"
                className="mt-0.5 size-6 shrink-0 text-mint-700"
              />
              <div>
                <p className="font-semibold text-navy">
                  Contrôle anti-arnaque : rien de bloquant.
                </p>
                {otherSignals.length ? (
                  <p className="text-sm text-navy/80">
                    À vérifier : {otherSignals.join(" · ")}.
                  </p>
                ) : null}
              </div>
            </Card>
          )}
          <p className="text-sm font-semibold text-muted">
            Comme le verra le candidat :
          </p>
          <Card className="flex flex-col gap-3 p-5">
            <div>
              <h2 className="font-display text-2xl leading-tight font-extrabold text-navy">
                {v.title || "Intitulé"}
              </h2>
              <p className="flex items-center gap-1 text-muted">
                {companyName} · <MapPin aria-hidden="true" className="size-4" />{" "}
                {v.city || "Ville"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {v.contractType ? <Chip>{v.contractType}</Chip> : null}
              <Chip>
                {WORK_MODES[v.workMode as keyof typeof WORK_MODES] ?? ""}
              </Chip>
              {v.salaryMin || v.salaryMax ? (
                <Chip>
                  {[money(v.salaryMin), money(v.salaryMax)]
                    .filter(Boolean)
                    .join(" – ")}
                </Chip>
              ) : null}
            </div>
            <p className="whitespace-pre-line text-navy/90">{v.description}</p>
            {v.missions ? (
              <section>
                <h3 className="font-bold text-navy">Missions</h3>
                <p className="whitespace-pre-line text-navy/90">{v.missions}</p>
              </section>
            ) : null}
            {v.requirements ? (
              <section>
                <h3 className="font-bold text-navy">Profil recherché</h3>
                <p className="whitespace-pre-line text-navy/90">
                  {v.requirements}
                </p>
              </section>
            ) : null}
            {v.skills.length ? (
              <div className="flex flex-wrap gap-2">
                {v.skills.map((s) => (
                  <Chip key={s} tone="mint">
                    {s}
                  </Chip>
                ))}
              </div>
            ) : null}
          </Card>
          {published ? (
            <p className="text-sm text-muted">
              Cette offre est en ligne : si ton entreprise n’est pas en
              publication directe, une modification la renvoie en validation.
            </p>
          ) : null}
        </div>
      ) : null}

      {state.status === "error" && !state.field ? (
        <p
          role="alert"
          className="rounded-field bg-danger-50 px-4 py-3 text-sm font-semibold text-[#b3262b]"
        >
          {state.message}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {step > 0 ? (
          <Button
            type="button"
            variant="secondary"
            onClick={() => go(step - 1)}
          >
            Retour
          </Button>
        ) : null}
        {current !== "apercu" ? (
          <Button
            type="button"
            onClick={() => go(step + 1)}
            className="flex-1 sm:flex-none"
          >
            Suivant
          </Button>
        ) : (
          <>
            {published ? null : (
              <button
                type="submit"
                name="intent"
                value="draft"
                disabled={pending}
                className="inline-flex min-h-12 items-center rounded-full border-2 border-navy bg-white px-6 font-bold text-navy disabled:opacity-50"
              >
                Enregistrer le brouillon
              </button>
            )}
            <button
              type="submit"
              name="intent"
              value={published ? "draft" : "submit"}
              disabled={pending || asksFees}
              className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-navy px-6 font-bold text-white disabled:opacity-50 sm:flex-none"
            >
              {pending
                ? "Envoi…"
                : published
                  ? "Enregistrer les modifications"
                  : "Publier l’offre"}
            </button>
          </>
        )}
      </div>
    </form>
  );
}
