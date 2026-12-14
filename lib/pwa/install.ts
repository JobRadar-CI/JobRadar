/** Installable app (M14): device detection and "not more than once a week" rules. */

export type Platform =
  | "android"
  | "ios-safari"
  | "ios-other" // Chrome, Firefox, Facebook… on iPhone: installing needs Safari
  | "desktop"
  | "other";

const IOS = /iphone|ipad|ipod/i;
const IOS_OTHER = /crios|fxios|edgios|opios|gsa\/|fban|fbav|instagram|line\//i;

/** Which install method applies to this browser. `touchPoints` spots iPads posing as Macs. */
export function detectPlatform(userAgent: string, touchPoints = 0): Platform {
  const ipadAsMac = /macintosh/i.test(userAgent) && touchPoints > 1;
  if (IOS.test(userAgent) || ipadAsMac)
    return IOS_OTHER.test(userAgent) ? "ios-other" : "ios-safari";
  if (/android/i.test(userAgent)) return "android";
  if (/windows|macintosh|linux|cros/i.test(userAgent)) return "desktop";
  return "other";
}

/** UI preferences only (no personal data), kept in localStorage. */
export const INSTALL_KEYS = {
  lastShown: "jr-install-shown-at",
  usefulAction: "jr-useful-action",
  installed: "jr-installed",
  bannerDismissed: "jr-install-banner-closed-at",
} as const;

export const SNOOZE_DAYS = 7;
const DAY = 86_400_000;

/** The install invitation comes back at most once a week. */
export function canShowAgain(lastShownAt: number | null, now = Date.now()) {
  return lastShownAt === null || now - lastShownAt >= SNOOZE_DAYS * DAY;
}

/** The invitation only appears after a first useful action (CV refait, offer kept). */
export function shouldInvite({
  standalone,
  installed,
  usefulAction,
  lastShownAt,
  canPrompt,
  platform,
  now = Date.now(),
}: {
  standalone: boolean;
  installed: boolean;
  usefulAction: boolean;
  lastShownAt: number | null;
  canPrompt: boolean;
  platform: Platform;
  now?: number;
}) {
  if (standalone || installed || !usefulAction) return false;
  if (!canShowAgain(lastShownAt, now)) return false;
  return canPrompt || platform === "ios-safari";
}

/** iPhone launch images (portrait): CSS width, height and pixel ratio. Made by scripts/pwa-assets.mjs. */
export const SPLASH_SCREENS: ReadonlyArray<readonly [number, number, number]> =
  [
    [440, 956, 3],
    [402, 874, 3],
    [430, 932, 3],
    [393, 852, 3],
    [428, 926, 3],
    [390, 844, 3],
    [375, 812, 3],
    [414, 896, 3],
    [414, 896, 2],
    [414, 736, 3],
    [375, 667, 2],
  ];

export const splashPath = ([w, h, dpr]: readonly [number, number, number]) =>
  `/splash/apple-splash-${w * dpr}x${h * dpr}.png`;

/** `<link rel="apple-touch-startup-image">` entries for Next metadata. */
export function appleStartupImages() {
  return SPLASH_SCREENS.map((screen) => {
    const [w, h, dpr] = screen;
    return {
      url: splashPath(screen),
      media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${dpr}) and (orientation: portrait)`,
    };
  });
}
