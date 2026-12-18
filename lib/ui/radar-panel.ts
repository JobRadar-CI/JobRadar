/** Opens the Radar side panel on computers (M12). Phones go to /radar instead. */
export const OPEN_RADAR_EVENT = "jobradar:open-radar";
export const DESKTOP_QUERY = "(min-width: 1024px)";

export function openRadarPanel(): boolean {
  if (
    typeof window === "undefined" ||
    !window.matchMedia(DESKTOP_QUERY).matches
  )
    return false;
  window.dispatchEvent(new Event(OPEN_RADAR_EVENT));
  return true;
}
