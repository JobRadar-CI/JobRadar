import { NextResponse, type NextRequest } from "next/server";
import { getAgentModel, RADAR_SOON, type AgentAnswer } from "@/lib/agent/model";
import { checkQuota } from "@/lib/payments/billing";
import { RATE_LIMIT_MESSAGE, withinRateLimit } from "@/lib/security/rate-limit";
import { getOrCreateConversation, saveMessage } from "@/lib/agent/conversation";
import { chatRequestSchema, type AgentEvent } from "@/lib/agent/types";
import { userSession } from "@/lib/applications/queries";

export const runtime = "nodejs";
export const maxDuration = 120;

/**
 * Chat with Radar (CLAUDE.md §9): checks the session and the daily allowance, saves the
 * user's message, runs the agent with the user's own tools, and streams the answer word
 * by word as JSON lines. The browser never talks to the AI provider.
 */
export async function POST(request: NextRequest) {
  const s = await userSession();
  if (!s)
    return NextResponse.json(
      { error: "Connecte-toi pour parler à Radar." },
      { status: 401 },
    );

  // No model configured: nothing is counted or saved, Radar says it is coming.
  const model = getAgentModel();
  if (!model)
    return NextResponse.json(
      { error: RADAR_SOON, unavailable: true },
      { status: 503 },
    );

  const body = chatRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success) {
    return NextResponse.json(
      { error: "Message vide ou trop long." },
      { status: 400 },
    );
  }

  // Counted before any answer (CLAUDE.md §9): free plan 30 a day, pass 300 a day.
  if (!(await withinRateLimit(s.db, "agent"))) {
    return NextResponse.json({ error: RATE_LIMIT_MESSAGE }, { status: 429 });
  }
  const quota = await checkQuota(s.db, "agent_messages");
  if (!quota.allowed) {
    return NextResponse.json(
      {
        error: `Tu as utilisé tes ${quota.limit} messages du jour avec Radar. Reviens demain, ou prends un pass pour continuer tout de suite.`,
        upgrade: quota.plan === "free",
      },
      { status: 429 },
    );
  }

  const conversationId = await getOrCreateConversation(s.db, s.userId);
  if (!conversationId) {
    return NextResponse.json(
      { error: "Radar est indisponible. Réessaie." },
      { status: 503 },
    );
  }
  const saved = await saveMessage(s.db, conversationId, "user", {
    text: body.data.message,
  });
  if (!saved) {
    return NextResponse.json(
      { error: "Radar est indisponible. Réessaie." },
      { status: 503 },
    );
  }

  let answer: AgentAnswer;
  try {
    answer = await model.answer({
      db: s.db,
      userId: s.userId,
      message: body.data.message,
      context: body.data.context,
    });
  } catch (error) {
    console.warn(
      `[agent] failed: ${error instanceof Error ? error.message.slice(0, 200) : "unknown"}`,
    );
    return NextResponse.json(
      { error: "Radar n’a pas pu répondre. Réessaie dans un instant." },
      { status: 500 },
    );
  }
  const stored = await saveMessage(
    s.db,
    conversationId,
    "assistant",
    answer.content,
    {
      model: answer.model,
      inputTokens: answer.inputTokens,
      outputTokens: answer.outputTokens,
    },
  );
  const message = stored ?? {
    id: crypto.randomUUID(),
    role: "assistant" as const,
    content: answer.content,
  };

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: AgentEvent) =>
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      // Word-by-word, like the model will (CLAUDE.md §20).
      for (const word of answer.content.text.split(/(?<=\s)/)) {
        send({ t: "delta", v: word });
        await new Promise((r) => setTimeout(r, 12));
      }
      send({ t: "done", message });
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
