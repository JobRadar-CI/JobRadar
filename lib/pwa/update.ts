/** Pages left in the background longer than this get fresh data on return. */
export const STALE_AFTER_MS = 60_000;

/** Whether the version online differs from the one this page runs. */
export function isNewVersion(running: string, online: unknown): boolean {
  return typeof online === "string" && online !== "" && online !== running;
}

/**
 * A new version is applied by reloading the page. Never under the user's hands: only
 * when they have not touched this screen yet, or when they move to another one.
 */
export function canReload(state: {
  outdated: boolean;
  touched: boolean;
}): boolean {
  return state.outdated && !state.touched;
}
