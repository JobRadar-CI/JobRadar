import { expect, test } from "vitest";
import { newPasswordSchema } from "@/lib/auth/password-rules";

test("a password is long enough and not an obvious one", () => {
  const ok = (v: string) => newPasswordSchema.safeParse(v).success;
  expect(ok("Lagune-2026!")).toBe(true);
  expect(ok("abc123")).toBe(false);
  expect(ok("12345678")).toBe(false);
  expect(ok("aaaaaaaaaa")).toBe(false);
  expect(ok("PassWord")).toBe(false);
});
