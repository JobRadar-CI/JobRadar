"use server";

import { findConversation, loadHistory } from "@/lib/agent/conversation";
import { getAgentModel } from "@/lib/agent/model";
import {
  loadStarterFacts,
  pickStarters,
  type Starter,
} from "@/lib/agent/starters";
import type { ChatMessage } from "@/lib/agent/types";
import { userSession } from "@/lib/applications/queries";
import { getSheetOffers } from "@/lib/payments/billing";
import type { SheetOffer } from "@/lib/payments/paywall";

export type RadarPanelData =
  | { status: "signed_out" | "soon" }
  | {
      status: "ok";
      history: ChatMessage[];
      offers: SheetOffer[];
      starters: Starter[];
    };

/**
 * What the Radar side panel needs when it opens on a computer (M12): the same data as
 * the /radar page, read with the user's own session.
 */
export async function loadRadarPanel(): Promise<RadarPanelData> {
  const s = await userSession();
  if (!s) return { status: "signed_out" };
  if (!getAgentModel()) return { status: "soon" };
  const conversationId = await findConversation(s.db);
  const [history, offers, facts] = await Promise.all([
    conversationId ? loadHistory(s.db, conversationId) : Promise.resolve([]),
    getSheetOffers(s.db),
    loadStarterFacts(s.db, s.userId).catch(() => null),
  ]);
  return {
    status: "ok",
    history,
    offers,
    starters: facts ? pickStarters(facts) : [],
  };
}
