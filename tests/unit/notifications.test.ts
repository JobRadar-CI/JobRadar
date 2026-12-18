import { describe, expect, it } from "vitest";
import {
  EMAIL_FROM,
  emailSender,
  resendEmailSender,
} from "@/lib/notifications/email";
import { groupByDay, safeInAppUrl } from "@/lib/notifications/center";
import {
  digestMessage,
  inboxRow,
  jobMessage,
  passExpiryMessage,
  planNotices,
  weekKey,
  reminderMessage,
  type MatchToNotify,
  type ReminderToNotify,
} from "@/lib/notifications/plan";
import { pushConfig } from "@/lib/notifications/push";
import {
  freshnessLabel,
  offlineSnapshotSchema,
  safeExternalUrl,
} from "@/lib/offline/snapshot";

const AYA = "11111111-1111-4111-8111-111111111111";
const KOFFI = "22222222-2222-4222-8222-222222222222";

const match = (
  userId: string,
  score: number,
  title = "Gestionnaire des stocks",
): MatchToNotify => ({
  userId,
  jobId: `00000000-0000-4000-8000-0000000000${score}`,
  score,
  title,
  company: "Savane Distribution",
  city: "Abobo",
});
const reminder = (userId: string): ReminderToNotify => ({
  userId,
  applicationId: "33333333-3333-4333-8333-333333333333",
  title: "Responsable entrepôt",
  company: "LogiCI",
  status: "sent",
});
const on = { newJobs: true, reminders: true, email: false, firstName: "Aya" };

describe("notification messages", () => {
  it("announces the best new offer and links to it", () => {
    const m = jobMessage(match(AYA, 94), 0);
    expect(m.title).toBe("Nouvelle offre à 94 % pour toi");
    expect(m.body).toBe(
      "Gestionnaire des stocks · Savane Distribution · Abobo",
    );
    expect(m.url).toBe("/offres/00000000-0000-4000-8000-000000000094");
  });

  it("groups several offers into one notification", () => {
    const m = jobMessage(match(AYA, 94), 2);
    expect(m.body).toMatch(/\(et 2 autres\)$/);
    expect(m.url).toBe("/offres");
  });

  it("opens Radar on the follow-up of the right application", () => {
    const m = reminderMessage(reminder(AYA), 0);
    expect(m.title).toBe("Pense à relancer LogiCI");
    expect(m.url).toBe(
      "/radar?sujet=relance&candidature=33333333-3333-4333-8333-333333333333",
    );
  });
});

describe("planNotices", () => {
  it("sends at most one offer notification and one reminder per person", () => {
    const notices = planNotices(
      [match(AYA, 91), match(AYA, 97), match(KOFFI, 92)],
      [reminder(AYA)],
      new Map([
        [AYA, on],
        [KOFFI, { ...on, firstName: "Koffi" }],
      ]),
    );
    const aya = notices.find((n) => n.userId === AYA)!;
    expect(aya.push).toHaveLength(2);
    expect(aya.push[0].title).toContain("97 %");
    expect(notices.find((n) => n.userId === KOFFI)!.push).toHaveLength(1);
  });

  it("respects what each person turned off", () => {
    const notices = planNotices(
      [match(AYA, 95)],
      [reminder(AYA)],
      new Map([[AYA, { ...on, newJobs: false }]]),
    );
    expect(notices[0].push.map((p) => p.tag)).toEqual(["reminders"]);
    expect(
      planNotices(
        [match(AYA, 95)],
        [],
        new Map([[AYA, { ...on, newJobs: false }]]),
      ),
    ).toEqual([]);
  });

  it("writes an e-mail only for people who asked for it", () => {
    expect(
      planNotices([match(AYA, 95)], [], new Map([[AYA, on]]))[0].email,
    ).toBeNull();
    const email = planNotices(
      [match(AYA, 95)],
      [],
      new Map([[AYA, { ...on, email: true }]]),
    )[0].email!;
    expect(email.subject).toBe("Une nouvelle offre pour toi sur JobRadar");
    expect(email.text).toMatch(/^Bonjour Aya,/);
    expect(email.text).toContain("Profil › Notifications");
  });

  it("skips people without a profile row", () => {
    expect(planNotices([match(AYA, 95)], [], new Map())).toEqual([]);
  });
});

describe("configuration", () => {
  it("needs both VAPID keys to send push notifications", () => {
    expect(pushConfig({})).toBeNull();
    expect(pushConfig({ NEXT_PUBLIC_VAPID_PUBLIC_KEY: "pub" })).toBeNull();
    expect(
      pushConfig({
        NEXT_PUBLIC_VAPID_PUBLIC_KEY: "pub",
        VAPID_PRIVATE_KEY: "priv",
        VAPID_SUBJECT: "mailto:contact@example.com",
      })?.subject,
    ).toBe("mailto:contact@example.com");
  });

  it("sends no e-mail until a Resend key is set", () => {
    expect(emailSender({})).toBeNull();
    expect(emailSender({ EMAIL_PROVIDER: "" })).toBeNull();
    expect(emailSender({ EMAIL_PROVIDER: "resend" })).toBeNull();
    expect(emailSender({ RESEND_API_KEY: "re_test" })?.name).toBe("resend");
    expect(
      emailSender({ EMAIL_PROVIDER: "demo", RESEND_API_KEY: "re_test" }),
    ).toBeNull();
    expect(
      emailSender({ EMAIL_PROVIDER: " Resend ", RESEND_API_KEY: "re_test" })
        ?.name,
    ).toBe("resend");
    expect(emailSender({ EMAIL_PROVIDER: "other" })).toBeNull();
  });

  it("sends through Resend from the JobRadar address and never throws", async () => {
    const calls: unknown[] = [];
    const ok = resendEmailSender({
      emails: {
        async send(payload) {
          calls.push(payload);
          return { data: { id: "1" }, error: null };
        },
      },
    });
    const message = { to: "a@example.com", subject: "Sujet", text: "Texte" };
    expect(await ok.send(message)).toBe("sent");
    expect(calls).toEqual([{ from: EMAIL_FROM, ...message }]);
    expect(EMAIL_FROM).toBe("Radar JobRadar <notifications@jobradar-ci.app>");

    const refused = resendEmailSender({
      emails: {
        send: async () => ({
          data: null,
          error: { name: "validation_error", statusCode: 422 },
        }),
      },
    });
    expect(await refused.send(message)).toBe("error");

    const broken = resendEmailSender({
      emails: {
        send: async () => {
          throw new Error("network down");
        },
      },
    });
    expect(await broken.send(message)).toBe("error");
  });
});

describe("offline copy", () => {
  it("only opens http(s) links from the offline page", () => {
    expect(safeExternalUrl("https://example.com/job")).toBe(
      "https://example.com/job",
    );
    expect(safeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(safeExternalUrl("pas une url")).toBeNull();
    expect(safeExternalUrl(null)).toBeNull();
  });

  it("says how fresh the copy is", () => {
    const now = new Date("2026-12-19T12:00:00Z");
    expect(freshnessLabel("2026-12-19T11:59:30Z", now)).toBe("à l’instant");
    expect(freshnessLabel("2026-12-19T11:20:00Z", now)).toBe("il y a 40 min");
    expect(freshnessLabel("2026-12-19T09:00:00Z", now)).toBe("il y a 3 h");
    expect(freshnessLabel("2026-12-18T12:00:00Z", now)).toBe("hier");
  });

  it("refuses a stored copy that does not have the expected shape", () => {
    expect(offlineSnapshotSchema.safeParse({ version: 2 }).success).toBe(false);
    expect(
      offlineSnapshotSchema.safeParse({
        version: 1,
        savedAt: "2026-12-19T12:00:00Z",
        firstName: null,
        jobs: [],
        cv: null,
      }).success,
    ).toBe(true);
  });
});

describe("notification centre (M6)", () => {
  it("keeps in-app links only", () => {
    expect(safeInAppUrl("/offres/abc")).toBe("/offres/abc");
    expect(safeInAppUrl("//evil.example")).toBeNull();
    expect(safeInAppUrl("/\\evil.example")).toBeNull();
    expect(safeInAppUrl("https://evil.example")).toBeNull();
    expect(safeInAppUrl(null)).toBeNull();
  });

  it("groups by day, newest first", () => {
    const now = new Date("2026-12-18T15:00:00Z");
    const n = (id: string, createdAt: string) => ({
      id,
      kind: "new_job",
      title: id,
      body: null,
      url: "/offres",
      readAt: null,
      createdAt,
    });
    const groups = groupByDay(
      [
        n("old", "2026-12-14T09:00:00Z"),
        n("today", "2026-12-18T08:00:00Z"),
        n("yesterday", "2026-12-17T20:00:00Z"),
        n("today-late", "2026-12-18T14:00:00Z"),
      ],
      now,
    );
    expect(groups.map((g) => g.label)).toEqual([
      "Aujourd’hui",
      "Hier",
      "Lundi 14 décembre",
    ]);
    expect(groups[0]!.items.map((i) => i.id)).toEqual(["today-late", "today"]);
  });

  it("stores every push with its kind", () => {
    const row = inboxRow(AYA, jobMessage(match(AYA, 93), 0), "new-jobs:x");
    expect(row).toMatchObject({
      user_id: AYA,
      kind: "new_job",
      url: expect.stringMatching(/^\/offres\//),
    });
  });

  it("warns two days before the end of a pass", () => {
    const now = new Date("2026-12-18T10:00:00Z");
    const m = passExpiryMessage("2026-12-20T10:00:00Z", now);
    expect(m.title).toBe("Ton pass se termine dans 2 jours");
    expect(m.url).toBe("/profil/abonnement");
    expect(passExpiryMessage("2026-12-19T09:00:00Z", now).title).toBe(
      "Ton pass se termine demain",
    );
  });

  it("writes the weekly digest only when there is news", () => {
    expect(digestMessage(0, 0)).toBeNull();
    expect(digestMessage(4, 1)?.title).toBe(
      "Cette semaine : 4 offres pour toi, 1 relance à faire",
    );
    expect(digestMessage(0, 2)?.url).toBe("/candidatures");
    expect(weekKey(new Date("2026-12-20T10:00:00Z"))).toBe("2026-12-14");
    expect(weekKey(new Date("2026-12-21T07:15:00Z"))).toBe("2026-12-21");
  });
});
