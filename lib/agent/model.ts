import { isServiceActive } from "@/lib/config/services";
import type { MessageContent } from "./types";
import type { SupabaseClient } from "@supabase/supabase-js";

/** What the agent needs to answer one user message. */
export type AgentTurn = {
  db: SupabaseClient;
  userId: string;
  message: string;
  context: unknown;
};

/**
 * The model behind Radar (CLAUDE.md §9). The Anthropic adapter (streaming, tools,
 * prompt caching, stop_reason checks) arrives with M9. Until then, and whenever
 * ANTHROPIC_API_KEY is missing, there is no model: Radar shows « Radar arrive très
 * bientôt » instead of invented answers.
 */
export interface AgentModel {
  name: string;
  answer(turn: AgentTurn): Promise<MessageContent>;
}

const ADAPTERS: AgentModel[] = [];

export function getAgentModel(
  env: Record<string, string | undefined> = process.env,
): AgentModel | null {
  if (!isServiceActive("anthropic", env)) return null;
  return ADAPTERS[0] ?? null;
}

export const RADAR_SOON = "Radar arrive très bientôt.";
