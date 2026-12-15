import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { RadarChat } from "@/components/features/radar/RadarChat";
import { RadarMark } from "@/components/ui/Logo";
import { findConversation, loadHistory } from "@/lib/agent/conversation";
import { loadStarterFacts, pickStarters } from "@/lib/agent/starters";
import { chatContextSchema, type ChatContext } from "@/lib/agent/types";
import { userSession } from "@/lib/applications/queries";
import { getSheetOffers } from "@/lib/payments/billing";

export const metadata: Metadata = { title: "Radar" };

const OPENERS: Record<NonNullable<ChatContext["sujet"]>, string> = {
  relance: "Aide-moi à relancer le recruteur",
  entretien: "J’ai un entretien, tu peux m’aider ?",
  lettre: "Aide-moi avec ma lettre de motivation",
};

export default async function RadarPage({
  searchParams,
}: {
  searchParams: Promise<{ sujet?: string; candidature?: string }>;
}) {
  const s = await userSession();
  if (!s) redirect("/connexion?next=/radar");
  const parsed = chatContextSchema.safeParse(await searchParams);
  const context: ChatContext = parsed.success ? parsed.data : {};
  const conversationId = await findConversation(s.db);
  const [history, offers, facts] = await Promise.all([
    conversationId ? loadHistory(s.db, conversationId) : Promise.resolve([]),
    getSheetOffers(s.db),
    // Opened on a precise subject: the opener is sent, no need for starters.
    context.sujet ? null : loadStarterFacts(s.db, s.userId).catch(() => null),
  ]);

  return (
    <div className="flex min-h-[calc(100dvh-10rem)] flex-col">
      <header className="sticky top-[env(safe-area-inset-top)] z-20 flex items-center gap-3 border-b border-line bg-white px-2 py-2">
        <Link
          href="/accueil"
          aria-label="Retour"
          className="grid size-11 place-items-center rounded-full text-navy hover:bg-bg"
        >
          <ArrowLeft aria-hidden="true" size={22} />
        </Link>
        <RadarMark size={40} />
        <div>
          <h1 className="font-bold leading-tight text-navy">Radar</h1>
          <p className="text-sm text-muted">Ton coach emploi</p>
        </div>
      </header>
      <RadarChat
        initial={history}
        context={context}
        opener={context.sujet ? OPENERS[context.sujet] : null}
        offers={offers}
        starters={facts ? pickStarters(facts) : []}
      />
    </div>
  );
}
