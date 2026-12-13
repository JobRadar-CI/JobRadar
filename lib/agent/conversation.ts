import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { toJson } from "@/lib/cv/store";
import {
  messageContentSchema,
  type ChatMessage,
  type MessageContent,
} from "./types";

type Db = SupabaseClient<Database>;

const DAY = 86_400_000;
/** Used when the free plan row cannot be read (CLAUDE.md §9: 30 messages a day). */
const DEFAULT_DAILY_LIMIT = 30;

/** The user's main conversation with Radar (created on first use). RLS: own rows. */
export async function getOrCreateConversation(
  db: Db,
  userId: string,
): Promise<string | null> {
  const { data } = await db
    .from("conversations")
    .select("id")
    .eq("context", "general")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (data) return data.id;
  const { data: created } = await db
    .from("conversations")
    .insert({ user_id: userId, context: "general", title: "Radar" })
    .select("id")
    .single();
  return created?.id ?? null;
}

export async function findConversation(db: Db): Promise<string | null> {
  const { data } = await db
    .from("conversations")
    .select("id")
    .eq("context", "general")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.id ?? null;
}

/** Last messages, oldest first. */
export async function loadHistory(
  db: Db,
  conversationId: string,
  limit = 40,
): Promise<ChatMessage[]> {
  const { data } = await db
    .from("messages")
    .select("id, role, content")
    .eq("conversation_id", conversationId)
    .in("role", ["user", "assistant"])
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []).reverse().flatMap((m) => {
    const content = messageContentSchema.safeParse(m.content);
    return content.success && (m.role === "user" || m.role === "assistant")
      ? [{ id: m.id, role: m.role, content: content.data }]
      : [];
  });
}

export async function saveMessage(
  db: Db,
  conversationId: string,
  role: "user" | "assistant",
  content: MessageContent,
  usage?: { model: string; inputTokens?: number; outputTokens?: number },
): Promise<ChatMessage | null> {
  const { data } = await db
    .from("messages")
    .insert({
      conversation_id: conversationId,
      role,
      content: toJson(content),
      model: usage?.model ?? null,
      input_tokens: usage?.inputTokens ?? null,
      output_tokens: usage?.outputTokens ?? null,
    })
    .select("id")
    .single();
  if (!data) return null;
  await db
    .from("conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", conversationId);
  return { id: data.id, role, content };
}

/**
 * Daily guard checked before each answer (CLAUDE.md §9). Lot 8 replaces it with the
 * full quota system (usage_counters, passes).
 */
export async function dailyAllowance(
  db: Db,
  now = new Date(),
): Promise<{ used: number; limit: number }> {
  const [{ count }, { data: plan }] = await Promise.all([
    db
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("role", "user")
      .gte("created_at", new Date(now.getTime() - DAY).toISOString()),
    db.from("plans").select("limits").eq("code", "free").maybeSingle(),
  ]);
  const limits = (plan?.limits ?? {}) as Record<string, unknown>;
  const limit =
    typeof limits.agent_messages_per_day === "number"
      ? limits.agent_messages_per_day
      : DEFAULT_DAILY_LIMIT;
  return { used: count ?? 0, limit };
}
