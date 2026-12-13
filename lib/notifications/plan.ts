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
