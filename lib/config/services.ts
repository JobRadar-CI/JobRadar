/**
 * Which external services are wired in this deployment.
 *
 * A service is "active" when every variable it needs is set, "inactive" otherwise.
 * An inactive service never throws and never shows invented content: callers read
 * `serviceStatus()` and show a clear French state instead (CLAUDE.md §0).
 * Only names are inspected here, never values in logs.
 */
export type ServiceId =
  | "anthropic"
  | "techmap"
  | "cinetpay"
  | "moneyfusion"
  | "resend"
  | "sms"
  | "embeddings"
  | "sentry";

type ServiceSpec = {
  /** Variables that must all be non-empty. */
  required: readonly string[];
  /** Short French message shown where the feature would be. */
  inactiveMessage: string;
};

export const SERVICES: Record<ServiceId, ServiceSpec> = {
  anthropic: {
    required: ["ANTHROPIC_API_KEY"],
    inactiveMessage: "Radar arrive très bientôt.",
  },
  techmap: {
    required: ["TECHMAP_API_KEY", "TECHMAP_API_HOST"],
    inactiveMessage: "Les offres arrivent, active une alerte.",
  },
  cinetpay: {
    required: ["CINETPAY_API_KEY", "CINETPAY_SITE_ID", "CINETPAY_SECRET"],
    inactiveMessage:
      "Paiement bientôt disponible, inscris-toi sur la liste d'attente.",
  },
  moneyfusion: {
    required: [
      "PAYMENT_PROVIDER",
      "MONEYFUSION_API_URL",
      "PAYMENT_WEBHOOK_SECRET",
    ],
    inactiveMessage:
      "Paiement bientôt disponible, inscris-toi sur la liste d'attente.",
  },
  resend: {
    required: ["RESEND_API_KEY"],
    inactiveMessage: "Les e-mails ne sont pas encore activés.",
  },
  sms: {
    required: ["SMS_PROVIDER", "SMS_API_KEY"],
    inactiveMessage: "La connexion par téléphone arrive bientôt.",
  },
  embeddings: {
    required: ["EMBEDDINGS_PROVIDER", "EMBEDDINGS_API_KEY"],
    inactiveMessage: "",
  },
  sentry: {
    required: ["SENTRY_DSN"],
    inactiveMessage: "",
  },
};

type Env = Record<string, string | undefined>;

export function isServiceActive(
  id: ServiceId,
  env: Env = process.env,
): boolean {
  return SERVICES[id].required.every((name) => Boolean(env[name]?.trim()));
}

export function serviceStatus(
  env: Env = process.env,
): Record<ServiceId, "active" | "inactive"> {
  const out = {} as Record<ServiceId, "active" | "inactive">;
  for (const id of Object.keys(SERVICES) as ServiceId[]) {
    out[id] = isServiceActive(id, env) ? "active" : "inactive";
  }
  return out;
}

/** Names of the missing variables, for docs and the admin system page. */
export function missingVariables(
  id: ServiceId,
  env: Env = process.env,
): string[] {
  return SERVICES[id].required.filter((name) => !env[name]?.trim());
}
