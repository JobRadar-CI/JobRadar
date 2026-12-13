/** When the user's recommendations must be recomputed (M2: at most once a minute after a change). */

export const MIN_REFRESH_GAP_MS = 60_000;
export const MAX_MATCH_AGE_MS = 86_400_000;

export type FreshnessInput = {
  hasMatches: boolean;
  /** Last time matches were computed (falls back to the profile's update time). */
  refreshedAt: string | null;
  cvUpdatedAt: string | null;
  prefsUpdatedAt: string | null;
};

const time = (iso: string | null) => (iso ? Date.parse(iso) : 0);

export function needsRefresh(input: FreshnessInput, now = Date.now()): boolean {
  const computedAt = time(input.refreshedAt);
  const changed =
    time(input.cvUpdatedAt) > computedAt ||
    time(input.prefsUpdatedAt) > computedAt;
  if (!input.hasMatches) return true;
  if (now - computedAt > MAX_MATCH_AGE_MS) return true;
  return changed && now - computedAt >= MIN_REFRESH_GAP_MS;
}
