import { describe, expect, it } from "vitest";
import {
  SERVICES,
  isServiceActive,
  missingVariables,
  serviceStatus,
  type ServiceId,
} from "@/lib/config/services";
import { getAgentModel } from "@/lib/agent/model";
import { configuredSources } from "@/lib/jobs/sources";
import { emailSender } from "@/lib/notifications/email";
import { paymentProvider } from "@/lib/payments";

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

describe("no simulated adapter in production", () => {
  const prod = {
    VERCEL_ENV: "production",
    PAYMENT_PROVIDER: "demo",
    EMAIL_PROVIDER: "demo",
    JOBRADAR_CATALOG_SOURCE: "demo",
  };

  it("never selects a demo payment, e-mail, job source or agent", () => {
    expect(paymentProvider(prod)).toBeNull();
    expect(emailSender(prod)).toBeNull();
    expect(configuredSources(prod).sources).toEqual([]);
    expect(getAgentModel(prod)).toBeNull();
  });
});
