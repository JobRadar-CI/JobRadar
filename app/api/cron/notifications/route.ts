import { NextResponse, type NextRequest } from "next/server";
import { isCronAuthorized } from "@/lib/cron";
import { emailSender } from "@/lib/notifications/email";
import {
  NOTIFY_SCORE,
  planNotices,
  type MatchToNotify,
  type Prefs,
  type ReminderToNotify,
} from "@/lib/notifications/plan";
import { pushConfig, sendPush } from "@/lib/notifications/push";
import { createServiceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const DAY = 86_400_000;

type JobRef = {
  title: string;
  company: string | null;
  city: string | null;
  expires_at: string | null;
  is_suspicious: boolean;
  published_at: string | null;
};

/**
 * Hourly notifications (CLAUDE.md §14), called by Supabase Cron with CRON_SECRET from
 * 07:15 to 20:15: new offers scored 90+ and due follow-up reminders. Each item is
 * announced once (notified_at / reminded_at). Returns counts only.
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

  const [{ data: matchRows }, { data: appRows }] = await Promise.all([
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
      .lte("next_reminder_at", now.toISOString())
      .limit(1000),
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

  const userIds = [...new Set([...matches, ...reminders].map((x) => x.userId))];
  const stats = {
    users: userIds.length,
    push: 0,
    gone: 0,
    failed: 0,
    emails: 0,
    emailErrors: 0,
  };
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

  for (const notice of planNotices(matches, reminders, prefs)) {
    if (push) {
      for (const device of (devices ?? []).filter(
        (d) => d.user_id === notice.userId,
      )) {
        for (const message of notice.push) {
          const outcome = await sendPush(push, device, message);
          if (outcome === "sent") stats.push++;
          else if (outcome === "gone") {
            stats.gone++;
            await db.from("push_subscriptions").delete().eq("id", device.id);
            break;
          } else stats.failed++;
        }
      }
    }
    if (notice.email && mailer) {
      // A failed lookup or send only counts as failed: the other users still get theirs.
      try {
        const { data } = await db.auth.admin.getUserById(notice.userId);
        const to = data.user?.email;
        if (to) {
          if ((await mailer.send({ to, ...notice.email })) === "sent")
            stats.emails++;
          else stats.emailErrors++;
        }
      } catch {
        stats.emailErrors++;
      }
    }
  }

  // Everything considered is marked, even when the user turned a kind off: turning it
  // back on later must not bring a flood of old news.
  const stamp = now.toISOString();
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

  console.info(`[cron/notifications] ${JSON.stringify(stats)}`);
  return NextResponse.json({ ok: true, ...stats });
}

export const GET = handle;
export const POST = handle;
