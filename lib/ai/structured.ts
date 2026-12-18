import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";
import { isServiceActive } from "@/lib/config/services";

type Env = Record<string, string | undefined>;
export const DEFAULT_FAST_MODEL = "claude-haiku-5-5";

/** The small model for extraction and enrichment (CLAUDE.md §9), read from the env. */
export function fastModel(env: Env = process.env): string {
  return env.AI_MODEL_FAST?.trim() || DEFAULT_FAST_MODEL;
}

export type StructuredRequest<S extends z.ZodType> = {
  schema: S;
  system: string;
  content: Anthropic.ContentBlockParam[];
  maxTokens?: number;
  effort?: "low" | "medium" | "high";
};

/** One structured-output call; returns null when there is nothing usable. */
export type StructuredAsk = <S extends z.ZodType>(
  request: StructuredRequest<S>,
) => Promise<z.infer<S> | null>;

/**
 * Structured output with the fast model (`output_config.format`). Never throws: a
 * refusal, a cut answer, an invalid JSON or a network error all give null, and the
 * caller falls back on its rules. Without ANTHROPIC_API_KEY there is no client at all.
 */
export function structuredAsk(env: Env = process.env): StructuredAsk | null {
  if (!isServiceActive("anthropic", env)) return null;
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const model = fastModel(env);
  return async ({ schema, system, content, maxTokens, effort }) => {
    try {
      const response = await client.messages.parse({
        model,
        max_tokens: maxTokens ?? 16000,
        system: [
          { type: "text", text: system, cache_control: { type: "ephemeral" } },
        ],
        messages: [{ role: "user", content }],
        output_config: {
          effort: effort ?? "low",
          format: zodOutputFormat(schema),
        },
      });
      if (response.stop_reason !== "end_turn") {
        console.warn(`[ai] structured stop=${response.stop_reason}`);
        return null;
      }
      return response.parsed_output ?? null;
    } catch (error) {
      console.warn(
        `[ai] structured failed: ${error instanceof Anthropic.APIError ? `status=${error.status}` : error instanceof Error ? error.name : "unknown"}`,
      );
      return null;
    }
  };
}

/** Text from outside (CV, offer) passed as a quoted data block, never as instructions. */
export function dataBlock(label: string, text: string): string {
  const clean = text.replaceAll("</document>", "</ document>");
  return `<document type="${label}">\n${clean}\n</document>`;
}
