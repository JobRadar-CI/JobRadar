"use client";

import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { cn } from "@/lib/ui/cn";

/** One-time code input: one box per digit, auto-advance, paste support. */
export function OtpInput({
  value,
  onChange,
  length = 6,
  label = "Code reçu",
  disabled,
}: {
  value: string;
  onChange: (code: string) => void;
  length?: number;
  label?: string;
  disabled?: boolean;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  const focus = (index: number) =>
    refs.current[Math.max(0, Math.min(length - 1, index))]?.focus();

  const setDigit = (index: number, digit: string) => {
    const next = digits.slice();
    next[index] = digit;
    onChange(next.join("").slice(0, length));
  };

  const onKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && !digits[index]) {
      event.preventDefault();
      setDigit(index - 1, "");
      focus(index - 1);
    } else if (event.key === "ArrowLeft") focus(index - 1);
    else if (event.key === "ArrowRight") focus(index + 1);
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, length);
    if (!pasted) return;
    event.preventDefault();
    onChange(pasted);
    focus(pasted.length);
  };

  return (
    <fieldset className="flex flex-col gap-1.5" disabled={disabled}>
      <legend className="mb-1.5 text-sm font-semibold text-navy">
        {label}
      </legend>
      <div className="flex gap-2">
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              refs.current[index] = el;
            }}
            value={digit}
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            maxLength={1}
            aria-label={`Chiffre ${index + 1} sur ${length}`}
            onChange={(event) => {
              const digitValue = event.target.value
                .replace(/\D/g, "")
                .slice(-1);
              setDigit(index, digitValue);
              if (digitValue) focus(index + 1);
            }}
            onKeyDown={(event) => onKeyDown(index, event)}
            onPaste={onPaste}
            className={cn(
              "h-14 w-12 rounded-field border-2 bg-white text-center font-display text-2xl font-bold text-navy",
              "transition-[border-color,transform] duration-150 ease-soft focus:scale-105 focus:border-navy focus:outline-none",
              digit ? "border-navy" : "border-line",
            )}
          />
        ))}
      </div>
    </fieldset>
  );
}
