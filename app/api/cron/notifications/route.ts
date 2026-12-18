import { NextResponse, type NextRequest } from "next/server";
import { isCronAuthorized } from "@/lib/cron";
import { collectAlerts } from "@/lib/notifications/alerts";
import { emailSender } from "@/lib/notifications/email";
import {
  NOTIFY_SCORE,
  PASS_WARNING_DAYS,
  digestMessage,
  inboxRow,
  passExpiryMessage,
  planNotices,
  weekKey,
  type MatchToNotify,
  type Prefs,
  type ReminderToNotify,
} from "@/lib/notifications/plan";
import {
  pushConfig,
  sendPush,
  type PushMessage,
} from "@/lib/notifications/push";
import { createServiceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const DAY = 86_400_000;
const appUrl = (
  process.env.NEXT_PUBLIC_APP_URL ?? "https://jobradar.app"
).replace(/\/$/, "");
/** Offers counted in the weekly digest (good matches, not only the 90+ pushed ones). */
const DIGEST_SCORE = 70;
/** Notifications are kept 90 days, then removed. */
const KEEP_DAYS = 90;

type JobRef = {
  title: string;
  company: string | null;
  city: string | null;
  expires_at: string | null;
  is_suspicious: boolean;
  published_at: string | null;
};

type Outgoing = {
  userId: string;
  message: PushMessage;
  dedupeKey: string;
  push: boolean;
};

const countBy = (ids: string[]) => {
  const counts = new Map<string, number>();
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  return counts;
};

/**
 * Hourly notifications (CLAUDE.md §14, M6), called by Supabase Cron with CRON_SECRET
 * from 07:15 to 20:15: new offers scored 90+, due follow-up reminders, passes ending
 * in 2 days and, on Mondays, the weekly digest. Every notice is written to the
 * notification centre first; push and e-mail follow. Each item is announced once
 * (notified_at, reminded_at, expiry_notified_at, dedupe keys). Returns counts only.
 */
async function handle(request: NextRequest) {
  if (!isCronAuthorized(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const db = createServiceClient();
  if (!db)
    return NextResponse.json({ error: "not configured" }, { status: 503 });
  const push = pushConfig();
  const mailer = emailSender();
  const now = new Date();
  const stamp = now.toISOString();
  const monday = now.getUTCDay() === 1;

  const [
    { data: matchRows },
    { data: appRows },
    { data: passRows },
    digestJobs,
    digestApps,
  ] = await Promise.all([
    db
      .from("job_matches")
      .select(
        "user_id, job_id, score, jobs!inner(title, company, city, expires_at, is_suspicious, published_at)",
      )
      .is("notified_at", null)
      .is("dismissed_at", null)
      .gte("score", NOTIFY_SCORE)
      .limit(1000),
    db
      .from("applications")
      .select(
        "id, user_id, status, next_reminder_at, reminded_at, jobs(title, company)",
      )
      .in("status", ["sent", "followed_up"])
      .lte("next_reminder_at", stamp)
      .limit(1000),
    db
      .from("subscriptions")
      .select("id, user_id, ends_at")
      .neq("plan", "free")
      .is("expiry_notified_at", null)
      .gt("ends_at", stamp)
      .lte(
        "ends_at",
        new Date(now.getTime() + PASS_WARNING_DAYS * DAY).toISOString(),
      )
      .limit(1000),
    monday
      ? db
          .from("job_matches")
          .select("user_id")
          .is("dismissed_at", null)
          .gte("score", DIGEST_SCORE)
          .gte("created_at", new Date(now.getTime() - 7 * DAY).toISOString())
          .limit(5000)
      : Promise.resolve({ data: [] as { user_id: string }[] }),
    monday
      ? db
          .from("applications")
          .select("user_id")
          .in("status", ["sent", "followed_up"])
          .lte(
            "next_reminder_at",
            new Date(now.getTime() + 7 * DAY).toISOString(),
          )
          .limit(5000)
      : Promise.resolve({ data: [] as { user_id: string }[] }),
  ]);

  const matches: MatchToNotify[] = (matchRows ?? []).flatMap((m) => {
    const job = m.jobs as unknown as JobRef;
    const fresh =
      !job.is_suspicious &&
      (!job.expires_at || Date.parse(job.expires_at) > now.getTime()) &&
      (!job.published_at ||
        Date.parse(job.published_at) > now.getTime() - 14 * DAY);
    return fresh
      ? [
          {
            userId: m.user_id,
            jobId: m.job_id,
            score: m.score,
            title: job.title,
            company: job.company,
            city: job.city,
          },
        ]
      : [];
  });
  const reminders: ReminderToNotify[] = (appRows ?? []).flatMap((a) => {
    if (!a.next_reminder_at) return [];
    if (
      a.reminded_at &&
      Date.parse(a.reminded_at) >= Date.parse(a.next_reminder_at)
    )
      return [];
    const job = a.jobs as unknown as {
      title: string;
      company: string | null;
    } | null;
    return [
      {
        userId: a.user_id,
        applicationId: a.id,
        title: job?.title ?? "ta candidature",
        company: job?.company ?? null,
        status: a.status,
      },
    ];
  });
  const digestJobCounts = countBy(
    (digestJobs.data ?? []).map((r) => r.user_id),
  );
  const digestReminderCounts = countBy(
    (digestApps.data ?? []).map((r) => r.user_id),
  );

  // A pass renewed before its end is not "ending": a later subscription wins.
  const passUsers = [...new Set((passRows ?? []).map((p) => p.user_id))];
  const { data: laterPasses } = passUsers.length
    ? await db
        .from("subscriptions")
        .select("user_id, ends_at")
        .in("user_id", passUsers)
        .neq("plan", "free")
        .gt(
          "ends_at",
          new Date(now.getTime() + PASS_WARNING_DAYS * DAY).toISOString(),
        )
    : { data: [] as { user_id: string; ends_at: string | null }[] };
  const renewed = new Set((laterPasses ?? []).map((p) => p.user_id));
  const passes = (passRows ?? []).filter(
    (p) => p.ends_at && !renewed.has(p.user_id),
  );

  const alerts = await collectAlerts(db, now);

  const userIds = [
    ...new Set([
      ...alerts.hits.map((x) => x.userId),
      ...matches.map((x) => x.userId),
      ...reminders.map((x) => x.userId),
      ...passes.map((x) => x.user_id),
      ...digestJobCounts.keys(),
      ...digestReminderCounts.keys(),
    ]),
  ];
  const stats = {
    users: userIds.length,
    inbox: 0,
    push: 0,
    gone: 0,
    failed: 0,
    emails: 0,
    emailErrors: 0,
  };

  // Old notices go, whatever happens next.
  await db
    .from("notifications")
    .delete()
    .lt("created_at", new Date(now.getTime() - KEEP_DAYS * DAY).toISOString());

  if (!userIds.length) return NextResponse.json({ ok: true, ...stats });

  const [{ data: profiles }, { data: devices }] = await Promise.all([
    db
      .from("profiles")
      .select(
        "user_id, full_name, notify_new_jobs, notify_reminders, notify_email",
      )
      .in("user_id", userIds),
    db
      .from("push_subscriptions")
      .select("id, user_id, endpoint, p256dh, auth")
      .in("user_id", userIds),
  ]);
  const prefs = new Map<string, Prefs & { firstName: string | null }>(
    (profiles ?? []).map((p) => [
      p.user_id,
      {
        newJobs: p.notify_new_jobs,
        reminders: p.notify_reminders,
        email: p.notify_email && mailer !== null,
        firstName: p.full_name?.split(" ")[0] ?? null,
      },
    ]),
  );

  const notices = planNotices(matches, reminders, prefs);
  const outgoing: Outgoing[] = notices.flatMap((n) =>
    n.push.map((message) => ({
      userId: n.userId,
      message,
      dedupeKey: `${message.tag}:${stamp}`,
      push: true,
    })),
  );
  for (const p of passes) {
    const pref = prefs.get(p.user_id);
    if (!pref) continue;
    outgoing.push({
      userId: p.user_id,
      message: passExpiryMessage(p.ends_at!, now),
      dedupeKey: `pass_expiry:${p.id}`,
      push: pref.reminders,
    });
  }
  if (monday) {
    const week = weekKey(now);
    for (const userId of userIds) {
      const pref = prefs.get(userId);
      const message = digestMessage(
        digestJobCounts.get(userId) ?? 0,
        digestReminderCounts.get(userId) ?? 0,
      );
      if (!pref || !message) continue;
      outgoing.push({
        userId,
        message,
        dedupeKey: `weekly_digest:${week}`,
        push: pref.newJobs || pref.reminders,
      });
    }
  }

  for (const hit of alerts.hits) {
    outgoing.push({
      userId: hit.userId,
      message: hit.message,
      dedupeKey: `alert:${hit.filterId}:${stamp}`,
      push: hit.push,
    });
  }

  // The centre first: only what was really new there is pushed, so the pass warning and
  // the digest never repeat even though the cron runs every hour.
  const { data: inserted, error: inboxError } = outgoing.length
    ? await db
        .from("notifications")
        .upsert(
          outgoing.map((o) => inboxRow(o.userId, o.message, o.dedupeKey)),
          { onConflict: "user_id,dedupe_key", ignoreDuplicates: true },
        )
        .select("user_id, dedupe_key")
    : { data: [], error: null };
  if (inboxError)
    console.warn(
      `[cron/notifications] inbox failed code=${inboxError.code ?? "unknown"}`,
    );
  const isNew = new Set(
    (inserted ?? []).map((r) => `${r.user_id}|${r.dedupe_key}`),
  );
  stats.inbox = isNew.size;
  // If the centre could not be written, offers and reminders are still pushed (they
  // are marked below); the pass warning and digest wait for the next run.
  const toPush = outgoing.filter(
    (o) =>
      o.push &&
      (inboxError
        ? o.message.tag === "new-jobs" ||
          o.message.tag === "reminders" ||
          o.message.tag === "alert"
        : isNew.has(`${o.userId}|${o.dedupeKey}`)),
  );

  if (push) {
    for (const o of toPush) {
      for (const device of (devices ?? []).filter(
        (d) => d.user_id === o.userId,
      )) {
        const outcome = await sendPush(push, device, o.message);
        if (outcome === "sent") stats.push++;
        else if (outcome === "gone") {
          stats.gone++;
          await db.from("push_subscriptions").delete().eq("id", device.id);
        } else stats.failed++;
      }
    }
  }

  const emails = [
    ...notices.flatMap((n) =>
      n.email ? [{ userId: n.userId, ...n.email }] : [],
    ),
    ...alerts.hits
      .filter((h) => h.email)
      .map((h) => ({
        userId: h.userId,
        subject: h.message.title,
        text: `${h.message.body}\n\nVoir les offres : ${appUrl}${h.message.url}\n\nRadar, ton coach emploi\nPour arrêter cette alerte : Profil › Mes alertes.`,
      })),
  ];
  for (const notice of emails) {
    if (!mailer) break;
    // A failed lookup or send only counts as failed: the other users still get theirs.
    try {
      const { data } = await db.auth.admin.getUserById(notice.userId);
      const to = data.user?.email;
      if (to) {
        if (
          (await mailer.send({
            to,
            subject: notice.subject,
            text: notice.text,
          })) === "sent"
        )
          stats.emails++;
        else stats.emailErrors++;
      }
    } catch {
      stats.emailErrors++;
    }
  }

  // Everything considered is marked, even when the user turned a kind off: turning it
  // back on later must not bring a flood of old news.
  for (const userId of new Set(matches.map((m) => m.userId))) {
    await db
      .from("job_matches")
      .update({ notified_at: stamp })
      .eq("user_id", userId)
      .in(
        "job_id",
        matches.filter((m) => m.userId === userId).map((m) => m.jobId),
      );
  }
  if (reminders.length) {
    await db
      .from("applications")
      .update({ reminded_at: stamp })
      .in(
        "id",
        reminders.map((r) => r.applicationId),
      );
  }
  if (!inboxError && passes.length) {
    await db
      .from("subscriptions")
      .update({ expiry_notified_at: stamp })
      .in(
        "id",
        passes.map((p) => p.id),
      );
  }

  if (alerts.checked.length) {
    await db
      .from("saved_filters")
      .update({ alert_checked_at: stamp })
      .in("id", alerts.checked);
  }

  console.info(`[cron/notifications] ${JSON.stringify(stats)}`);
  return NextResponse.json({ ok: true, ...stats });
}

export const GET = handle;
export const POST = handle;
