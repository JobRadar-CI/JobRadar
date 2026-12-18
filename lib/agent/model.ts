import type { SupabaseClient } from "@supabase/supabase-js";
import { isServiceActive } from "@/lib/config/services";
import type { Database } from "@/lib/supabase/database.types";
import { anthropicModel } from "./anthropic";
import type { MessageContent } from "./types";

/** What the agent needs to answer one user message. */
export type AgentTurn = {
  db: SupabaseClient<Database>;
  userId: string;
  message: string;
  context: unknown;
};

/** The answer and what it cost, logged with the message (CLAUDE.md §9). */
export type AgentAnswer = {
  content: MessageContent;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
};

/**
 * The model behind Radar (CLAUDE.md §9): the Anthropic adapter (tools, prompt caching,
 * stop_reason checks). Whenever ANTHROPIC_API_KEY is missing there is no model: Radar
 * shows « Radar arrive très bientôt » instead of invented answers.
 */
export interface AgentModel {
  name: string;
  answer(turn: AgentTurn): Promise<AgentAnswer>;
}

export function getAgentModel(
  env: Record<string, string | undefined> = process.env,
): AgentModel | null {
  if (!isServiceActive("anthropic", env)) return null;
  return anthropicModel(env);
}

export const RADAR_SOON = "Radar arrive très bientôt.";
