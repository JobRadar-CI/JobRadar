import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { DEFAULT_MAIN_MODEL } from "@/lib/agent/anthropic";
import { dataBlock } from "@/lib/ai/structured";
import {
  REWRITE_SYSTEM,
  rewriteDocument,
  rewriteSchema,
  type RewriteProposal,
} from "./ai-rewrite";
import type { CvProfile } from "./schema";

/** One rewriting request; null on a refusal, a cut answer or any error. */
export async function askRewrite(
  profile: CvProfile,
  target: string,
  env: Record<string, string | undefined> = process.env,
): Promise<RewriteProposal | null> {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const model = env.AI_MODEL_MAIN?.trim() || DEFAULT_MAIN_MODEL;
  try {
    const message = await client.beta.messages
      .stream({
        model,
        max_tokens: 32000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: [
          {
            type: "text",
            text: REWRITE_SYSTEM,
            cache_control: { type: "ephemeral" },
          },
        ],
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: dataBlock("cv", rewriteDocument(profile)) },
              ...(target
                ? [
                    {
                      type: "text" as const,
                      text: dataBlock("poste-vise", target),
                    },
                  ]
                : []),
            ],
          },
        ],
        output_config: {
          effort: "high",
          format: zodOutputFormat(rewriteSchema),
        },
      })
      .finalMessage();
    console.info(
      `[cv-rewrite] model=${message.model} in=${message.usage.input_tokens} out=${message.usage.output_tokens} stop=${message.stop_reason}`,
    );
    if (message.stop_reason !== "end_turn") return null;
    const text = message.content.flatMap((b) =>
      b.type === "text" ? [b.text] : [],
    );
    const parsed = rewriteSchema.safeParse(JSON.parse(text.at(-1) ?? ""));
    return parsed.success ? parsed.data : null;
  } catch (error) {
    console.warn(
      `[cv-rewrite] failed: ${error instanceof Anthropic.APIError ? `status=${error.status}` : error instanceof Error ? error.name : "unknown"}`,
    );
    return null;
  }
}
