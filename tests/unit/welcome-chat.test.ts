import { expect, test } from "vitest";
import { dayLabel, timeLabel } from "@/lib/agent/chat-time";
import { justConfirmed, welcomeNext } from "@/lib/auth/welcome";

const now = new Date("2026-12-23T12:00:00Z");

test("the thank-you page is for a freshly confirmed account only", () => {
  expect(justConfirmed("2026-12-23T11:59:00Z", now.getTime())).toBe(true);
  expect(justConfirmed("2026-12-20T11:59:00Z", now.getTime())).toBe(false);
  expect(justConfirmed(null, now.getTime())).toBe(false);
  expect(welcomeNext("/onboarding/cv")).toBe("/accueil");
  expect(welcomeNext("/recrutement")).toBe("/recrutement");
});

test("the chat dates and times its messages", () => {
  expect(timeLabel("2026-12-23T08:05:00Z")).toBe("08:05");
  expect(dayLabel("2026-12-23T08:05:00Z", now)).toBe("Aujourd’hui");
  expect(dayLabel("2026-12-22T23:00:00Z", now)).toBe("Hier");
  expect(dayLabel("2026-12-01T10:00:00Z", now)).toBe("1 décembre 2026");
  expect(dayLabel(undefined, now)).toBe("");
});
