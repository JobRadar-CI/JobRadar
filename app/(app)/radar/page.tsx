import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Briefcase, FileText, ListChecks } from "lucide-react";
import { RadarChat } from "@/components/features/radar/RadarChat";
import { RadarMark } from "@/components/ui/Logo";
import { findConversation, loadHistory } from "@/lib/agent/conversation";
import { getAgentModel, RADAR_SOON } from "@/lib/agent/model";
import { loadStarterFacts, pickStarters } from "@/lib/agent/starters";
import { chatContextSchema, type ChatContext } from "@/lib/agent/types";
import { userSession } from "@/lib/applications/queries";
import { getSheetOffers } from "@/lib/payments/billing";

export const metadata: Metadata = { title: "Radar" };
// Android: the keyboard shrinks the page, so the writing field stays above it.
export const viewport: Viewport = {
  themeColor: "#081D35",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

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
  if (!getAgentModel()) return <RadarSoon />;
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
    <div
      data-chat
      className="fixed inset-0 z-40 flex flex-col bg-bg lg:left-60"
    >
      <header className="flex shrink-0 items-center gap-3 border-b border-line bg-white px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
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

const WITHOUT_AI = [
  { href: "/offres", label: "Voir mes offres", icon: Briefcase },
  {
    href: "/cv/editer",
    label: "Refaire mon CV avec le créateur",
    icon: FileText,
  },
  { href: "/candidatures", label: "Suivre mes candidatures", icon: ListChecks },
];

/** No model configured: say so plainly and offer what works without AI. */
function RadarSoon() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 px-4 pt-10 pb-8 text-center">
      <RadarMark size={64} />
      <h1 className="font-display text-2xl font-extrabold text-navy">
        {RADAR_SOON}
      </h1>
      <p className="text-muted">
        En attendant, tout le reste de JobRadar fonctionne déjà pour toi.
      </p>
      <ul className="flex w-full flex-col gap-2">
        {WITHOUT_AI.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex min-h-12 items-center gap-3 rounded-card border border-line bg-white px-4 font-semibold text-navy hover:border-navy"
            >
              <Icon aria-hidden="true" className="size-5 text-mint-600" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
