import {
  useId,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/ui/cn";
import type { RecruiterFormState } from "@/lib/recruiters/actions";

const control =
  "w-full rounded-field border bg-white px-4 text-base text-navy transition-[border-color,box-shadow] duration-150 ease-soft focus:outline-none focus:ring-4";
const ok = "border-line focus:border-navy focus:ring-navy/10";
const ko = "border-danger focus:ring-danger/15";

export function fieldError(state: RecruiterFormState, field: string) {
  return state.status === "error" && state.field === field
    ? state.message
    : undefined;
}

function Shell({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-navy">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm font-semibold text-[#b3262b]">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function SelectField({
  label,
  error,
  hint,
  options,
  placeholder,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  error?: string;
  hint?: string;
  placeholder: string;
  options: readonly { value: string; label: string }[];
}) {
  const id = useId();
  return (
    <Shell id={id} label={label} error={error} hint={hint}>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={
          error ? `${id}-error` : hint ? `${id}-hint` : undefined
        }
        className={cn(control, "min-h-12", error ? ko : ok)}
        {...props}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Shell>
  );
}

export function TextareaField({
  label,
  error,
  hint,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  error?: string;
  hint?: string;
}) {
  const id = useId();
  return (
    <Shell id={id} label={label} error={error} hint={hint}>
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={
          error ? `${id}-error` : hint ? `${id}-hint` : undefined
        }
        className={cn(control, "min-h-28 py-3", error ? ko : ok)}
        {...props}
      />
    </Shell>
  );
}

export function FormMessage({ state }: { state: RecruiterFormState }) {
  if (state.status === "error" && !state.field)
    return (
      <p
        role="alert"
        className="rounded-field bg-danger-50 px-4 py-3 text-sm font-semibold text-[#b3262b]"
      >
        {state.message}
      </p>
    );
  if (state.status === "ok")
    return (
      <p
        role="status"
        className="rounded-field bg-mint-100 px-4 py-3 text-sm font-semibold text-mint-700"
      >
        {state.message}
      </p>
    );
  return null;
}
