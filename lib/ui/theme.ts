export const THEMES = ["clair", "sombre", "auto"] as const;
export type Theme = (typeof THEMES)[number];
/** An interface preference only, no personal data (CLAUDE.md §21). */
export const THEME_KEY = "jobradar-theme";
export const THEME_EVENT = "jobradar-theme-change";

export const parseTheme = (value: unknown): Theme =>
  THEMES.includes(value as Theme) ? (value as Theme) : "auto";

export const nextTheme = (theme: Theme): Theme =>
  THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length]!;

/**
 * Runs before the first paint, so the page never flashes in the wrong colours, and
 * follows the device while the choice is « automatique ». Our own fixed code.
 */
export const THEME_SCRIPT = `(function(){var m=matchMedia("(prefers-color-scheme: dark)");function a(){var t;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}var d=t==="sombre"||(t!=="clair"&&m.matches);document.documentElement.dataset.theme=d?"dark":"light"}a();m.addEventListener("change",a);addEventListener("${THEME_EVENT}",a);addEventListener("storage",a)})()`;
