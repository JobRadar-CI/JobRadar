"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import {
  THEME_EVENT,
  THEME_KEY,
  THEMES,
  nextTheme,
  parseTheme,
  type Theme,
} from "@/lib/ui/theme";
import { cn } from "@/lib/ui/cn";

const LOOK = {
  clair: { label: "Clair", icon: Sun },
  sombre: { label: "Sombre", icon: Moon },
  auto: { label: "Auto", icon: Monitor },
} as const;

/** Kept for this visit when the browser refuses storage (private mode). */
let memory: Theme = "auto";

function read(): Theme {
  try {
    return parseTheme(window.localStorage.getItem(THEME_KEY));
  } catch {
    return memory;
  }
}

function choose(theme: Theme) {
  memory = theme;
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Private mode: the choice lasts for this page only.
    const dark =
      theme === "sombre" ||
      (theme === "auto" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

function subscribe(listener: () => void) {
  window.addEventListener(THEME_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(THEME_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

const useTheme = () =>
  useSyncExternalStore(subscribe, read, () => "auto" as Theme);

/** The three choices side by side. */
export function ThemeChoice() {
  const theme = useTheme();
  return (
    <div
      role="group"
      aria-label="Apparence"
      className="grid grid-cols-3 gap-1 rounded-full border border-line bg-bg p-1"
    >
      {THEMES.map((value) => {
        const { label, icon: Icon } = LOOK[value];
        return (
          <button
            key={value}
            type="button"
            aria-pressed={theme === value}
            onClick={() => choose(value)}
            className={cn(
              "inline-flex min-h-12 flex-col items-center justify-center rounded-full px-1 py-1 text-sm font-bold",
              theme === value ? "bg-navy text-white" : "text-muted",
            )}
          >
            <Icon aria-hidden="true" size={18} />
            {label}
          </button>
        );
      })}
    </div>
  );
}

/** One round button for headers: light, dark, automatic in turn. */
export function ThemeButton() {
  const theme = useTheme();
  const { label, icon: Icon } = LOOK[theme];
  const next = nextTheme(theme);
  return (
    <button
      type="button"
      onClick={() => choose(next)}
      aria-label={`Apparence : ${label}. Passer en ${LOOK[next].label}`}
      title={`Apparence : ${label}`}
      className="grid size-11 shrink-0 place-items-center rounded-full text-navy hover:bg-navy/5"
    >
      <Icon aria-hidden="true" size={20} />
    </button>
  );
}
