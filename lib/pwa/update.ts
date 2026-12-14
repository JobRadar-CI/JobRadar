/**
 * A new service worker is waiting and an older one controls the page: offer the update.
 * On the very first visit there is no controller and the worker starts at once.
 */
export function promptsForUpdate(
  waiting: unknown | null,
  controller: unknown | null,
): boolean {
  return waiting !== null && controller !== null;
}
