import { describe, expect, it } from "vitest";
import {
  SERVICES,
  isServiceActive,
  missingVariables,
  serviceStatus,
  type ServiceId,
} from "@/lib/config/services";

const ids = Object.keys(SERVICES) as ServiceId[];

describe("service configuration", () => {
  it.each(ids)("%s is inactive without its variables", (id) => {
    expect(isServiceActive(id, {})).toBe(false);
    expect(missingVariables(id, {})).toEqual([...SERVICES[id].required]);
  });

  it.each(ids)("%s is active once every variable is set", (id) => {
    const env = Object.fromEntries(
      SERVICES[id].required.map((name) => [name, "set"]),
    );
    expect(isServiceActive(id, env)).toBe(true);
    expect(missingVariables(id, env)).toEqual([]);
  });

  it("treats blank values as missing", () => {
    expect(isServiceActive("anthropic", { ANTHROPIC_API_KEY: "  " })).toBe(
      false,
    );
  });

  it("reports every service", () => {
    const status = serviceStatus({ SENTRY_DSN: "x" });
    expect(Object.keys(status).sort()).toEqual([...ids].sort());
    expect(status.sentry).toBe("active");
    expect(status.anthropic).toBe("inactive");
  });
});
