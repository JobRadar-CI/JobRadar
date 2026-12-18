import type { ApplicationStatus } from "./schema";

export type StatusTone = "mint" | "dark" | "warn" | "blue" | "neutral";

export type ApplicationState = {
  status: ApplicationStatus;
  nextReminderAt: string | null;
  channel?: "self" | "jobradar";
  recruiterStage?: string | null;
  recruiterSeenAt?: string | null;
};

/** M5 · What the candidate sees of the recruiter's pipeline. */
export function recruiterChip(
  app: ApplicationState,
): { label: string; tone: StatusTone } | null {
  if (app.channel !== "jobradar") return null;
  switch (app.recruiterStage) {
    case "shortlisted":
      return { label: "Présélectionnée", tone: "mint" };
    case "interview":
      return { label: "Entretien proposé", tone: "dark" };
    case "offer":
      return { label: "Offre reçue", tone: "mint" };
    case "hired":
      return { label: "Embauche confirmée", tone: "mint" };
    case "rejected":
      return { label: "Non retenue", tone: "neutral" };
    default:
      return app.recruiterSeenAt
        ? { label: "Vue par le recruteur", tone: "blue" }
        : { label: "Envoyée via JobRadar", tone: "mint" };
  }
}

/** A sent application whose reminder date has passed. */
export function needsFollowUp(
  app: ApplicationState,
  now = new Date(),
): boolean {
  return (
    (app.status === "sent" || app.status === "followed_up") &&
    app.nextReminderAt !== null &&
    Date.parse(app.nextReminderAt) <= now.getTime()
  );
}

/** Chip shown on an application (maquette 11). */
export function statusChip(
  app: ApplicationState,
  now = new Date(),
): { label: string; tone: StatusTone } {
  const recruiter = recruiterChip(app);
  if (recruiter) return recruiter;
  if (needsFollowUp(app, now)) return { label: "À relancer", tone: "warn" };
  switch (app.status) {
    case "prepared":
      return { label: "À envoyer", tone: "blue" };
    case "sent":
      return { label: "Envoyée", tone: "mint" };
    case "followed_up":
      return { label: "Relancée", tone: "mint" };
    case "interview":
      return { label: "Entretien", tone: "dark" };
    case "offer":
      return { label: "Offre reçue", tone: "mint" };
    case "rejected":
      return { label: "Non retenue", tone: "neutral" };
  }
}

/** Choices offered to update an application, in the order of the hiring process. */
export const STATUS_CHOICES: Array<{
  status: ApplicationStatus;
  label: string;
}> = [
  { status: "sent", label: "J’ai postulé" },
  { status: "followed_up", label: "J’ai relancé" },
  { status: "interview", label: "J’ai un entretien" },
  { status: "offer", label: "J’ai reçu une offre" },
  { status: "rejected", label: "Pas retenue" },
];

export const APPLICATION_FILTERS = [
  { key: "toutes", label: "Toutes", statuses: null },
  { key: "envoyees", label: "Envoyées", statuses: ["sent", "followed_up"] },
  { key: "entretien", label: "Entretien", statuses: ["interview"] },
  { key: "reponse", label: "Réponse", statuses: ["offer", "rejected"] },
] as const satisfies ReadonlyArray<{
  key: string;
  label: string;
  statuses: readonly ApplicationStatus[] | null;
}>;
export type ApplicationFilter = (typeof APPLICATION_FILTERS)[number]["key"];

/** Columns of the computer view (M12), in the order an application moves. */
export const APPLICATION_COLUMNS = [
  { key: "prepared", label: "À envoyer", statuses: ["prepared"] },
  { key: "sent", label: "Envoyées", statuses: ["sent", "followed_up"] },
  { key: "interview", label: "Entretien", statuses: ["interview"] },
  { key: "answer", label: "Réponse", statuses: ["offer", "rejected"] },
] as const satisfies ReadonlyArray<{
  key: string;
  label: string;
  statuses: readonly ApplicationStatus[];
}>;

export function columnOf(status: ApplicationStatus) {
  return APPLICATION_COLUMNS.find((c) =>
    (c.statuses as readonly ApplicationStatus[]).includes(status),
  )!;
}

const DAY = 86_400_000;

/** Days until the follow-up reminder after a status change (null = no reminder). */
export function reminderDays(status: ApplicationStatus): number | null {
  if (status === "sent") return 5;
  if (status === "followed_up") return 7;
  return null;
}

export function reminderFor(
  status: ApplicationStatus,
  now = new Date(),
): string | null {
  const days = reminderDays(status);
  return days === null
    ? null
    : new Date(now.getTime() + days * DAY).toISOString();
}

/** "aujourd’hui", "hier", "il y a 3 j". */
export function daysAgoLabel(
  iso: string | null,
  now = new Date(),
): string | null {
  if (!iso) return null;
  const days = Math.floor((now.getTime() - Date.parse(iso)) / DAY);
  if (days <= 0) return "aujourd’hui";
  if (days === 1) return "hier";
  return `il y a ${days} j`;
}
