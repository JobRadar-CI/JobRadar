import { NextResponse } from "next/server";
import { userSession } from "@/lib/applications/queries";
import { withinRateLimit } from "@/lib/security/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * "Télécharger mes données" (CLAUDE.md §15): everything JobRadar keeps about the
 * signed-in user, as one JSON file. Read with the user's own session, so RLS limits
 * every query to their rows. Technical columns (embeddings) are left out.
 */
export async function GET() {
  const s = await userSession();
  if (!s)
    return NextResponse.json(
      { error: "Connecte-toi d’abord." },
      { status: 401 },
    );
  if (!(await withinRateLimit(s.db, "data_export"))) {
    return NextResponse.json(
      { error: "Réessaie dans un moment." },
      { status: 429 },
    );
  }
  const { db, userId } = s;
  // Anonymous line for the compliance page (M10); never blocks the download.
  const { error: logError } = await db.rpc("record_data_export");
  if (logError)
    console.warn(
      `[account] export log failed code=${logError.code ?? "unknown"}`,
    );

  const { data: profile } = await db
    .from("profiles")
    .select(
      "id, full_name, phone, city, target_role, education_level, years_experience, salary_expectation_fcfa, mobility, availability, consent_ai_at, consent_visibility, notify_new_jobs, notify_reminders, notify_email, created_at, updated_at",
    )
    .eq("user_id", userId)
    .maybeSingle();

  const { data: conversations } = await db
    .from("conversations")
    .select("id, title, context, created_at")
    .eq("user_id", userId);
  const conversationIds = (conversations ?? []).map((c) => c.id);

  const [
    items,
    cvs,
    matches,
    saved,
    applications,
    messages,
    subscriptions,
    payments,
    usage,
    devices,
  ] = await Promise.all([
    profile
      ? db
          .from("profile_items")
          .select("kind, data, position")
          .eq("profile_id", profile.id)
      : Promise.resolve({ data: [] }),
    db
      .from("cv_documents")
      .select("kind, structured, score, template, job_id, version, created_at")
      .eq("user_id", userId),
    db
      .from("job_matches")
      .select("job_id, score, reasons, seen_at, dismissed_at")
      .eq("user_id", userId),
    db.from("saved_jobs").select("job_id, created_at").eq("user_id", userId),
    db
      .from("applications")
      .select(
        "job_id, status, cover_letter, next_reminder_at, notes, created_at, updated_at",
      )
      .eq("user_id", userId),
    conversationIds.length
      ? db
          .from("messages")
          .select("conversation_id, role, content, created_at")
          .in("conversation_id", conversationIds)
          .order("created_at")
      : Promise.resolve({ data: [] }),
    db
      .from("subscriptions")
      .select("plan, starts_at, ends_at")
      .eq("user_id", userId),
    db
      .from("payments")
      .select(
        "plan, amount_fcfa, provider, operator, status, created_at, paid_at",
      )
      .eq("user_id", userId),
    db.from("usage_counters").select("*").eq("user_id", userId),
    db
      .from("push_subscriptions")
      .select("created_at, updated_at")
      .eq("user_id", userId),
  ]);

  const body = {
    exported_at: new Date().toISOString(),
    note: "Toutes les données que JobRadar garde sur toi. Les fichiers CV d’origine se téléchargent depuis l’écran « Mon CV ».",
    profile: profile ? { ...profile, id: undefined } : null,
    profile_items: items.data ?? [],
    cv_documents: cvs.data ?? [],
    job_matches: matches.data ?? [],
    saved_jobs: saved.data ?? [],
    applications: applications.data ?? [],
    conversations: conversations ?? [],
    messages: messages.data ?? [],
    subscriptions: subscriptions.data ?? [],
    payments: payments.data ?? [],
    usage_counters: (usage.data ?? []).map((row) => ({
      ...row,
      id: undefined,
      user_id: undefined,
    })),
    notification_devices: devices.data ?? [],
  };
  const day = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="jobradar-mes-donnees-${day}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
