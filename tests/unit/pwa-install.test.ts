import { describe, expect, test } from "vitest";
import {
  appleStartupImages,
  canShowAgain,
  detectPlatform,
  shouldInvite,
} from "@/lib/pwa/install";
import { canReload, isNewVersion } from "@/lib/pwa/update";

const UA = {
  android:
    "Mozilla/5.0 (Linux; Android 13; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36",
  iphoneSafari:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  iphoneChrome:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1",
  iphoneFacebook:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/470.0]",
  ipadAsMac:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15",
  windows:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
};

describe("detectPlatform", () => {
  test("recognises each install method", () => {
    expect(detectPlatform(UA.android)).toBe("android");
    expect(detectPlatform(UA.iphoneSafari)).toBe("ios-safari");
    expect(detectPlatform(UA.iphoneChrome)).toBe("ios-other");
    expect(detectPlatform(UA.iphoneFacebook)).toBe("ios-other");
    expect(detectPlatform(UA.windows)).toBe("desktop");
  });

  test("an iPad posing as a Mac is still an iPad", () => {
    expect(detectPlatform(UA.ipadAsMac, 5)).toBe("ios-safari");
    expect(detectPlatform(UA.ipadAsMac, 0)).toBe("desktop");
  });
});

describe("install invitation", () => {
  const now = Date.UTC(2026, 11, 14);
  const day = 86_400_000;
  const base = {
    standalone: false,
    installed: false,
    usefulAction: true,
    lastShownAt: null,
    canPrompt: true,
    platform: "android" as const,
    now,
  };

  test("appears after a first useful action, never before", () => {
    expect(shouldInvite(base)).toBe(true);
    expect(shouldInvite({ ...base, usefulAction: false })).toBe(false);
  });

  test("never inside the installed app", () => {
    expect(shouldInvite({ ...base, standalone: true })).toBe(false);
    expect(shouldInvite({ ...base, installed: true })).toBe(false);
  });

  test("at most once a week", () => {
    expect(shouldInvite({ ...base, lastShownAt: now - 3 * day })).toBe(false);
    expect(shouldInvite({ ...base, lastShownAt: now - 7 * day })).toBe(true);
    expect(canShowAgain(null, now)).toBe(true);
  });

  test("Android needs its install event; iPhone Safari gets the guide", () => {
    expect(shouldInvite({ ...base, canPrompt: false })).toBe(false);
    expect(
      shouldInvite({ ...base, canPrompt: false, platform: "ios-safari" }),
    ).toBe(true);
    expect(
      shouldInvite({ ...base, canPrompt: false, platform: "ios-other" }),
    ).toBe(false);
  });
});

test("iPhone launch images target each screen in portrait", () => {
  const images = appleStartupImages();
  expect(images).toHaveLength(11);
  expect(images[0]).toEqual({
    url: "/splash/apple-splash-1320x2868.png",
    media:
      "(device-width: 440px) and (device-height: 956px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
  });
});

test("reloads for a new version, never under the user's hands", () => {
  expect(isNewVersion("abc", "def")).toBe(true);
  expect(isNewVersion("abc", "abc")).toBe(false);
  expect(isNewVersion("abc", undefined)).toBe(false);
  expect(canReload({ outdated: true, touched: false })).toBe(true);
  expect(canReload({ outdated: true, touched: true })).toBe(false);
  expect(canReload({ outdated: false, touched: false })).toBe(false);
});
