import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { toJson } from "@/lib/cv/store";
import {
  messageContentSchema,
  type ChatMessage,
  type MessageContent,
} from "./types";

type Db = SupabaseClient<Database>;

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
    .select("id, role, content, created_at")
    .eq("conversation_id", conversationId)
    .in("role", ["user", "assistant"])
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []).reverse().flatMap((m) => {
    const content = messageContentSchema.safeParse(m.content);
    return content.success && (m.role === "user" || m.role === "assistant")
      ? [
          {
            id: m.id,
            role: m.role,
            content: content.data,
            at: m.created_at,
          },
        ]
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
