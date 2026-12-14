"use client";

import { X } from "lucide-react";
import { useId, useState } from "react";
import { addTags, bulletsFromText, clean } from "@/lib/cv/content";
import { cn } from "@/lib/ui/cn";

/**
 * Form fields of the content sheets. Each keeps what is typed (spaces included) and
 * hands the cleaned value to the CV at every change, so the preview follows the typing
 * and the CV is saved field by field.
 */

const INPUT =
  "min-h-11 w-full min-w-0 rounded-[14px] border border-line bg-white px-3 py-2 text-base text-navy outline-none focus:border-navy focus:ring-2 focus:ring-navy/20";

function Field({
  label,
  hint,
  error,
  children,
  id,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
  id: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-semibold text-navy">
        {label}
      </label>
      {children}
      {hint ? <p className="text-sm text-muted">{hint}</p> : null}
      {error ? (
        <p role="alert" className="text-sm font-semibold text-[#b3262b]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({
  label,
  value,
  onChange,
  maxLength,
  required,
  hint,
  type = "text",
  inputMode,
  autoComplete,
  error,
  autoFocus,
}: {
  label: string;
  value: string | null;
  onChange: (v: string | null) => void;
  maxLength: number;
  required?: boolean;
  hint?: string;
  type?: "text" | "email" | "tel" | "url";
  inputMode?: "numeric" | "text" | "email" | "tel" | "url";
  autoComplete?: string;
  error?: string | null;
  autoFocus?: boolean;
}) {
  const id = useId();
  const [text, setText] = useState(value ?? "");
  // « À remplir » shows once the field was touched, not on an empty new item.
  const [touched, setTouched] = useState(false);
  const missing = required && touched && !clean(text);
  return (
    <Field
      id={id}
      label={required ? `${label} (obligatoire)` : label}
      hint={hint}
      error={error ?? (missing ? "À remplir pour apparaître sur le CV." : null)}
    >
      <input
        id={id}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        data-autofocus={autoFocus ? "" : undefined}
        maxLength={maxLength}
        value={text}
        aria-invalid={!!error || !!missing}
        onBlur={() => setTouched(true)}
        onChange={(e) => {
          setText(e.target.value);
          setTouched(true);
          onChange(clean(e.target.value));
        }}
        className={INPUT}
      />
    </Field>
  );
}

export function AreaField({
  label,
  value,
  onChange,
  maxLength,
  hint,
  rows = 4,
}: {
  label: string;
  value: string | null;
  onChange: (v: string | null) => void;
  maxLength: number;
  hint?: string;
  rows?: number;
}) {
  const id = useId();
  const [text, setText] = useState(value ?? "");
  return (
    <Field
      id={id}
      label={label}
      hint={hint ?? `${text.length}/${maxLength} caractères`}
    >
      <textarea
        id={id}
        rows={rows}
        maxLength={maxLength}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(e.target.value.trim() ? e.target.value.trim() : null);
        }}
        className={cn(INPUT, "leading-relaxed")}
      />
    </Field>
  );
}

/** One line per bullet point. */
export function BulletsField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const id = useId();
  const [text, setText] = useState(value.join("\n"));
  return (
    <Field
      id={id}
      label={label}
      hint="Une réalisation par ligne. Commence par un verbe, ajoute un chiffre si tu en as un."
    >
      <textarea
        id={id}
        rows={5}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(
            bulletsFromText(e.target.value)
              .slice(0, 20)
              .map((b) => b.slice(0, 400)),
          );
        }}
        className={cn(INPUT, "leading-relaxed")}
      />
    </Field>
  );
}

export function MonthField({
  label,
  value,
  onChange,
  error,
  disabled,
}: {
  label: string;
  value: string | null;
  onChange: (v: string | null) => void;
  error?: string | null;
  disabled?: boolean;
}) {
  const id = useId();
  // A year alone ("2019") is shown as January of that year.
  const shown = value && /^\d{4}$/.test(value) ? `${value}-01` : (value ?? "");
  return (
    <Field id={id} label={label} error={error}>
      <input
        id={id}
        type="month"
        value={shown}
        disabled={disabled}
        aria-invalid={!!error}
        onChange={(e) =>
          onChange(/^\d{4}-\d{2}$/.test(e.target.value) ? e.target.value : null)
        }
        className={cn(INPUT, "disabled:opacity-50")}
      />
    </Field>
  );
}

export function CheckField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 items-center justify-between gap-3 font-semibold text-navy">
      {label}
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-6 accent-[#081D35]"
      />
    </label>
  );
}

/** Short words as chips: type, press Enter or a comma; × removes one. */
export function TagsField({
  label,
  value,
  onChange,
  max,
  maxLength,
  placeholder,
}: {
  label: string;
  value: string[];
  onChange: (v: string[]) => void;
  max: number;
  maxLength: number;
  placeholder: string;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const commit = () => {
    if (!text.trim()) return;
    onChange(addTags(value, text.slice(0, maxLength), max));
    setText("");
  };
  return (
    <Field
      id={id}
      label={label}
      hint={`${value.length}/${max}. Sépare par une virgule ou appuie sur Entrée.`}
    >
      {value.length ? (
        <ul className="flex flex-wrap gap-2" aria-label={label}>
          {value.map((tag, i) => (
            <li
              key={tag}
              className="flex items-center gap-1 rounded-full bg-mint-100 py-1 pr-1 pl-3 text-navy"
            >
              {tag}
              <button
                type="button"
                aria-label={`Retirer ${tag}`}
                onClick={() => onChange(value.filter((_, j) => j !== i))}
                className="grid size-9 place-items-center rounded-full hover:bg-white"
              >
                <X aria-hidden="true" size={16} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex gap-2">
        <input
          id={id}
          value={text}
          maxLength={maxLength * 3}
          placeholder={placeholder}
          disabled={value.length >= max}
          onChange={(e) => {
            if (/[,;]/.test(e.target.value)) {
              onChange(addTags(value, e.target.value, max));
              setText("");
            } else setText(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            }
          }}
          className={INPUT}
        />
        <button
          type="button"
          onClick={commit}
          className="min-h-11 shrink-0 rounded-full bg-navy px-4 font-semibold text-white disabled:opacity-40"
          disabled={!text.trim()}
        >
          Ajouter
        </button>
      </div>
    </Field>
  );
}
