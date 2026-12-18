import type { PushMessage } from "./push";

/** Score from which a new offer is worth a notification (CLAUDE.md §17, lot 9). */
export const NOTIFY_SCORE = 90;

export type MatchToNotify = {
  userId: string;
  jobId: string;
  score: number;
  title: string;
  company: string | null;
  city: string | null;
};
export type ReminderToNotify = {
  userId: string;
  applicationId: string;
  title: string;
  company: string | null;
  status: string;
};
export type Prefs = { newJobs: boolean; reminders: boolean; email: boolean };

export type UserNotice = {
  userId: string;
  push: PushMessage[];
  /** Plain-text e-mail, only when the user opted in. */
  email: { subject: string; text: string } | null;
};

const where = (company: string | null, city: string | null) =>
  [company, city].filter(Boolean).join(" · ");

export function jobMessage(best: MatchToNotify, others: number): PushMessage {
  return {
    title: `Nouvelle offre à ${best.score} % pour toi`,
    body:
      `${best.title}${where(best.company, best.city) ? ` · ${where(best.company, best.city)}` : ""}` +
      (others > 0 ? ` (et ${others} autre${others > 1 ? "s" : ""})` : ""),
    url: others > 0 ? "/offres" : `/offres/${best.jobId}`,
    tag: "new-jobs",
  };
}

export function reminderMessage(
  first: ReminderToNotify,
  others: number,
): PushMessage {
  const who = first.company ?? `l’offre « ${first.title} »`;
  return {
    title:
      first.status === "followed_up"
        ? `Relance encore ${who}`
        : `Pense à relancer ${who}`,
    body:
      `Ta candidature « ${first.title} » attend une réponse. Radar t’a préparé le message.` +
      (others > 0
        ? ` ${others} autre${others > 1 ? "s" : ""} relance${others > 1 ? "s" : ""} aussi.`
        : ""),
    url: `/radar?sujet=relance&candidature=${first.applicationId}`,
    tag: "reminders",
  };
}

function emailText(
  firstName: string | null,
  jobs: MatchToNotify[],
  reminders: ReminderToNotify[],
) {
  const lines = [`Bonjour${firstName ? ` ${firstName}` : ""},`, ""];
  if (jobs.length) {
    lines.push(
      jobs.length > 1
        ? `Radar a trouvé ${jobs.length} nouvelles offres qui te correspondent très bien :`
        : "Radar a trouvé une nouvelle offre qui te correspond très bien :",
    );
    for (const j of jobs.slice(0, 5))
      lines.push(
        `- ${j.title}${where(j.company, j.city) ? ` (${where(j.company, j.city)})` : ""} : ${j.score} %`,
      );
    lines.push("");
  }
  if (reminders.length) {
    lines.push("C’est le bon moment pour relancer :");
    for (const r of reminders.slice(0, 5))
      lines.push(`- ${r.title}${r.company ? ` (${r.company})` : ""}`);
    lines.push("");
  }
  lines.push(
    "Ouvre JobRadar pour tout voir.",
    "",
    "Radar, ton coach emploi",
    "Tu reçois cet e-mail car tu l’as demandé. Pour l’arrêter : Profil › Notifications.",
  );
  return lines.join("\n");
}

/**
 * Turns what is due into at most one "new offers" notification and one "reminders"
 * notification per user (no flood), plus an optional e-mail summary.
 */
export function planNotices(
  matches: MatchToNotify[],
  reminders: ReminderToNotify[],
  prefs: Map<string, Prefs & { firstName: string | null }>,
): UserNotice[] {
  const users = new Set([
    ...matches.map((m) => m.userId),
    ...reminders.map((r) => r.userId),
  ]);
  const notices: UserNotice[] = [];
  for (const userId of users) {
    const p = prefs.get(userId);
    if (!p) continue;
    const jobs = p.newJobs
      ? matches
          .filter((m) => m.userId === userId)
          .sort((a, b) => b.score - a.score)
      : [];
    const due = p.reminders ? reminders.filter((r) => r.userId === userId) : [];
    const push: PushMessage[] = [];
    if (jobs.length) push.push(jobMessage(jobs[0], jobs.length - 1));
    if (due.length) push.push(reminderMessage(due[0], due.length - 1));
    if (!push.length) continue;
    const email = p.email
      ? {
          subject: jobs.length
            ? `${jobs.length > 1 ? `${jobs.length} nouvelles offres` : "Une nouvelle offre"} pour toi sur JobRadar`
            : "Pense à relancer tes candidatures",
          text: emailText(p.firstName, jobs, due),
        }
      : null;
    notices.push({ userId, push, email });
  }
  return notices;
}

/** Kinds stored in `notifications.kind` (M6). */
export type NotificationKind =
  | "new_job"
  | "reminder"
  | "recruiter_message"
  | "pass_expiry"
  | "cv_viewed"
  | "weekly_digest"
  | "alert";

const KIND_BY_TAG: Record<string, NotificationKind> = {
  "new-jobs": "new_job",
  reminders: "reminder",
  "pass-expiry": "pass_expiry",
  "weekly-digest": "weekly_digest",
  alert: "alert",
};

/** The notification-centre row matching a push message (M6: every push has one). */
export function inboxRow(
  userId: string,
  message: PushMessage,
  dedupeKey: string,
) {
  return {
    user_id: userId,
    kind: KIND_BY_TAG[message.tag] ?? "alert",
    title: message.title.slice(0, 200),
    body: message.body.slice(0, 500),
    url: message.url,
    dedupe_key: dedupeKey.slice(0, 200),
  };
}

/** Days before the end of a pass when the user is warned (M6, J-2). */
export const PASS_WARNING_DAYS = 2;

const dayMonth = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    timeZone: "Africa/Abidjan",
  }).format(new Date(iso));

export function passExpiryMessage(endsAt: string, now: Date): PushMessage {
  const days = Math.max(
    1,
    Math.ceil((Date.parse(endsAt) - now.getTime()) / 86_400_000),
  );
  return {
    title:
      days > 1
        ? `Ton pass se termine dans ${days} jours`
        : "Ton pass se termine demain",
    body: `Il prend fin le ${dayMonth(endsAt)}. Prolonge-le pour garder tes offres illimitées et l’aide de Radar.`,
    url: "/profil/abonnement",
    tag: "pass-expiry",
  };
}

/** Weekly summary, or null when there is nothing worth saying. */
export function digestMessage(
  jobs: number,
  reminders: number,
): PushMessage | null {
  if (jobs <= 0 && reminders <= 0) return null;
  const parts = [
    jobs > 0 ? `${jobs} offre${jobs > 1 ? "s" : ""} pour toi` : null,
    reminders > 0
      ? `${reminders} relance${reminders > 1 ? "s" : ""} à faire`
      : null,
  ].filter(Boolean);
  return {
    title: `Cette semaine : ${parts.join(", ")}`,
    body: "Ouvre JobRadar pour voir tes meilleures offres et tes candidatures.",
    url: reminders > 0 && jobs === 0 ? "/candidatures" : "/accueil",
    tag: "weekly-digest",
  };
}

/** Monday (UTC, same as Abidjan) that starts the week of `now`: the digest key. */
export function weekKey(now: Date): string {
  const d = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/** Is a saved-search alert due? "immediate" every run, daily and weekly by window. */
export function isAlertDue(
  frequency: string,
  checkedAt: string | null,
  now: Date,
): boolean {
  if (frequency === "off") return false;
  if (frequency === "immediate" || !checkedAt) return true;
  const elapsed = now.getTime() - Date.parse(checkedAt);
  // An hour of slack: the cron runs at :15, a little earlier or later each day.
  if (frequency === "daily") return elapsed >= 23 * 3_600_000;
  if (frequency === "weekly") return elapsed >= (7 * 24 - 1) * 3_600_000;
  return false;
}

/** "Alerte « Comptable Abidjan » : 3 nouvelles offres". */
export function alertMessage(
  name: string,
  count: number,
  titles: string[],
  url: string,
): PushMessage {
  return {
    title: `Alerte « ${name} » : ${count} nouvelle${count > 1 ? "s" : ""} offre${count > 1 ? "s" : ""}`,
    body:
      titles.slice(0, 3).join(" · ") +
      (count > titles.slice(0, 3).length ? " et d’autres" : ""),
    url,
    tag: "alert",
  };
}
