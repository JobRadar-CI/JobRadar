"use client";

import Link from "next/link";
import { UpgradeSheet } from "@/components/features/billing/UpgradeSheet";
import { passHref, type SheetOffer } from "@/lib/payments/paywall";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import { RadarMark } from "@/components/ui/Logo";
import type { AgentEvent, ChatContext, ChatMessage } from "@/lib/agent/types";
import { cn } from "@/lib/ui/cn";

class ChatError extends Error {
  constructor(
    message: string,
    readonly upgrade: boolean,
  ) {
    super(message);
  }
}

const WELCOME: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content: {
    text: "Bonjour ! Je suis Radar, ton coach emploi. Je peux te trouver des offres, préparer une candidature, t’entraîner à un entretien ou t’aider à relancer un recruteur.",
    suggestions: [
      "Trouve-moi des offres",
      "Prépare un entretien",
      "Relancer un recruteur",
    ],
  },
};

/** Chat with Radar (maquette 12): streamed answers, quick replies, internal links. */
export function RadarChat({
  initial,
  context,
  opener,
  offers = [],
}: {
  initial: ChatMessage[];
  context: ChatContext;
  opener: string | null;
  /** Paid plans, for the upgrade sheet when the daily messages are used up. */
  offers?: SheetOffer[];
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(
    initial.length ? initial : [WELCOME],
  );
  const [streaming, setStreaming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{
    text: string;
    retry: string;
    upgrade?: boolean;
  } | null>(null);
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const openerSent = useRef(false);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, streaming, busy, error]);

  const send = useCallback(
    async (text: string) => {
      const message = text.trim();
      if (!message || busy) return;
      setError(null);
      setBusy(true);
      setDraft("");
      // Optimistic: the user's message shows at once (CLAUDE.md §20).
      setMessages((m) => [
        ...m,
        { id: `local-${Date.now()}`, role: "user", content: { text: message } },
      ]);
      try {
        const response = await fetch("/api/agent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message, context }),
        });
        if (!response.ok || !response.body) {
          const body = (await response.json().catch(() => null)) as {
            error?: string;
            upgrade?: boolean;
          } | null;
          throw new ChatError(
            body?.error ?? "Radar n’a pas pu répondre. Réessaie.",
            body?.upgrade === true,
          );
        }
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let text = "";
        setStreaming("");
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.trim()) continue;
            const event = JSON.parse(line) as AgentEvent;
            if (event.t === "delta") {
              text += event.v;
              setStreaming(text);
            } else if (event.t === "done") {
              setMessages((m) => [...m, event.message]);
            } else {
              throw new Error(event.message);
            }
          }
        }
      } catch (e) {
        setError({
          text:
            e instanceof Error
              ? e.message
              : "Radar n’a pas pu répondre. Réessaie.",
          retry: message,
          upgrade: e instanceof ChatError && e.upgrade,
        });
      } finally {
        setStreaming(null);
        setBusy(false);
      }
    },
    [busy, context],
  );

  // Opened from "Relancer avec Radar" or "S’entraîner à l’entretien": ask right away.
  useEffect(() => {
    if (opener && !openerSent.current) {
      openerSent.current = true;
      void send(opener);
    }
  }, [opener, send]);

  const last = messages.at(-1);
  const suggestions =
    !busy && last?.role === "assistant" ? (last.content.suggestions ?? []) : [];

  return (
    <div className="flex flex-1 flex-col">
      <ol aria-live="polite" className="flex flex-1 flex-col gap-4 px-4 py-4">
        {messages.map((m) => (
          <Bubble key={m.id} message={m} />
        ))}
        {streaming !== null ? (
          <Bubble
            message={{
              id: "streaming",
              role: "assistant",
              content: { text: streaming },
            }}
          />
        ) : null}
        {busy && !streaming ? (
          <li className="flex items-center gap-3 text-muted">
            <RadarMark size={36} className="shrink-0" />
            <span className="animate-pulse">Radar écrit…</span>
          </li>
        ) : null}
        {error?.upgrade && offers.length ? (
          <UpgradeSheet
            key={error.retry}
            context="messages"
            offers={offers}
            depuis="/radar"
          />
        ) : null}
        {error ? (
          <li
            role="alert"
            className="flex flex-col items-start gap-2 pl-12 text-danger"
          >
            {error.text}
            {error.upgrade ? (
              <Link
                href={passHref("messages", "/radar")}
                className="inline-flex min-h-11 items-center rounded-full bg-navy px-4 font-semibold text-white"
              >
                Voir les pass
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMessages((m) => m.slice(0, -1));
                  void send(error.retry);
                }}
                className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 font-semibold text-navy"
              >
                Réessayer
              </button>
            )}
          </li>
        ) : null}
        {suggestions.length ? (
          <li className="flex flex-wrap gap-2 pl-12">
            {suggestions.map((s, i) => (
              <button
                key={s}
                type="button"
                onClick={() => void send(s)}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold transition-transform duration-150 ease-soft active:scale-[0.97]",
                  i === 0
                    ? "border-navy bg-navy text-white"
                    : "border-line bg-white text-navy hover:border-navy",
                )}
              >
                {s}
              </button>
            ))}
          </li>
        ) : null}
      </ol>
      <div ref={endRef} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(draft);
        }}
        className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] flex items-center gap-2 border-t border-line bg-bg/95 px-4 py-3 backdrop-blur lg:bottom-0"
      >
        <label htmlFor="radar-input" className="sr-only">
          Ton message à Radar
        </label>
        <input
          id="radar-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={1000}
          autoComplete="off"
          placeholder="Écris à Radar…"
          className="min-h-12 flex-1 rounded-full border border-line bg-white px-5 text-base text-navy placeholder:text-muted focus:border-navy focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !draft.trim()}
          aria-label="Envoyer"
          className="grid size-12 shrink-0 place-items-center rounded-full bg-navy text-white transition-transform duration-150 ease-soft active:scale-[0.94] disabled:opacity-40"
        >
          <ArrowUp aria-hidden="true" size={22} />
        </button>
      </form>
    </div>
  );
}

function Bubble({ message }: { message: ChatMessage }) {
  const mine = message.role === "user";
  return (
    <li
      className={cn(
        "flex animate-rise gap-3",
        mine ? "justify-end" : "items-start",
      )}
    >
      {mine ? null : <RadarMark size={36} className="shrink-0" />}
      <div
        className={cn(
          "max-w-[85%] rounded-[18px] px-4 py-3 whitespace-pre-line",
          mine
            ? "rounded-br-md bg-blue text-white"
            : "rounded-tl-md border border-line bg-white text-navy",
        )}
      >
        {message.content.text}
        {message.content.links?.length ? (
          <span className="mt-3 flex flex-col items-start gap-1">
            {message.content.links.map((l) => {
              const className =
                "inline-flex min-h-11 items-center font-semibold text-blue underline-offset-2 hover:underline";
              // API routes (PDF download) need a full page request, not client routing.
              return l.href.startsWith("/api/") ? (
                <a key={l.href} href={l.href} className={className}>
                  {l.label} →
                </a>
              ) : (
                <Link
                  key={l.href}
                  href={l.href}
                  prefetch={false}
                  className={className}
                >
                  {l.label} →
                </Link>
              );
            })}
          </span>
        ) : null}
      </div>
    </li>
  );
}
