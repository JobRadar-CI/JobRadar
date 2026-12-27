"use client";

import Link from "next/link";
import { UpgradeSheet } from "@/components/features/billing/UpgradeSheet";
import { passHref, type SheetOffer } from "@/lib/payments/paywall";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { ChevronRight, SendHorizontal } from "lucide-react";
import { chatSegments } from "@/lib/agent/format";
import type { Starter } from "@/lib/agent/starters";
import { dayLabel, timeLabel } from "@/lib/agent/chat-time";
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
  starters = [],
}: {
  initial: ChatMessage[];
  context: ChatContext;
  opener: string | null;
  /** Paid plans, for the upgrade sheet when the daily messages are used up. */
  offers?: SheetOffer[];
  /** What Radar proposes when the chat opens (chantier 4), chosen without AI. */
  starters?: Starter[];
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(
    initial.length
      ? initial
      : [
          starters.length
            ? { ...WELCOME, content: { text: WELCOME.content.text } }
            : WELCOME,
        ],
  );
  const [started, setStarted] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [streaming, setStreaming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{
    text: string;
    retry: string;
    upgrade?: boolean;
  } | null>(null);
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const openerSent = useRef(false);

  // The conversation scrolls on its own: header and writing field stay in place.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, streaming, busy, error]);

  // The field grows with the text, so that everything typed stays readable.
  useEffect(() => {
    const field = inputRef.current;
    if (!field) return;
    field.style.height = "auto";
    field.style.height = `${field.scrollHeight + 2}px`;
  }, [draft]);

  const send = useCallback(
    async (text: string) => {
      const message = text.trim();
      if (!message || busy) return;
      setError(null);
      setStarted(true);
      setBusy(true);
      setDraft("");
      // Optimistic: the user's message shows at once (CLAUDE.md §20).
      setMessages((m) => [
        ...m,
        {
          id: `local-${Date.now()}`,
          role: "user",
          content: { text: message },
          at: new Date().toISOString(),
        },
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
              const answer = { ...event.message, at: new Date().toISOString() };
              setMessages((m) => [...m, answer]);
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

  const showStarters = starters.length > 0 && !started && !opener && !busy;
  const last = messages.at(-1);
  const suggestions =
    !busy && !showStarters && last?.role === "assistant"
      ? (last.content.suggestions ?? [])
      : [];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={listRef}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#e9efec] bg-[radial-gradient(rgba(8,29,53,0.06)_1px,transparent_1px)] bg-[length:18px_18px]"
      >
        <ol aria-live="polite" className="flex flex-col gap-1.5 px-3 py-3">
          {messages.map((m, i) => {
            const day = dayLabel(m.at);
            const newDay = day && day !== dayLabel(messages[i - 1]?.at);
            return (
              <Fragment key={m.id}>
                {newDay ? (
                  <li className="my-1 self-center rounded-lg bg-white/90 px-3 py-1 text-[13px] font-semibold text-muted shadow-sm">
                    {day}
                  </li>
                ) : null}
                <Bubble message={m} />
              </Fragment>
            );
          })}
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
            <li className="self-start rounded-2xl rounded-tl-none bg-white px-3 py-2 text-muted shadow-sm">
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
              className="flex flex-col items-start gap-2 rounded-2xl bg-white px-3 py-2 text-danger shadow-sm"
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
          {showStarters ? (
            <li className="mt-2 flex flex-col gap-2">
              <p
                id="radar-starters"
                className="text-sm font-semibold text-muted"
              >
                Par quoi on commence ?
              </p>
              <ul
                aria-labelledby="radar-starters"
                className="flex flex-col gap-2"
              >
                {starters.map((s) => (
                  <li key={s.id}>
                    <StarterButton
                      starter={s}
                      onPrompt={(text) => void send(text)}
                      onDraft={(text) => {
                        setStarted(true);
                        setDraft(text);
                        requestAnimationFrame(() => {
                          const input = inputRef.current;
                          input?.focus();
                          input?.setSelectionRange(text.length, text.length);
                        });
                      }}
                    />
                  </li>
                ))}
              </ul>
            </li>
          ) : null}
          {suggestions.length ? (
            <li className="mt-1 flex flex-wrap gap-2">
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
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(draft);
        }}
        className="flex shrink-0 items-end gap-2 border-t border-line bg-[#f0f2f5] px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        <label htmlFor="radar-input" className="sr-only">
          Ton message à Radar
        </label>
        <textarea
          id="radar-input"
          ref={inputRef}
          rows={1}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            // On a computer Enter sends; on a phone it starts a new line.
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing &&
              window.matchMedia("(pointer: fine)").matches
            ) {
              e.preventDefault();
              void send(draft);
            }
          }}
          maxLength={1000}
          placeholder="Message"
          className="max-h-[35dvh] min-h-12 flex-1 resize-none rounded-3xl border border-line bg-white px-4 py-[11px] text-base leading-6 text-navy placeholder:text-muted focus:border-navy focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !draft.trim()}
          aria-label="Envoyer"
          className="grid size-12 shrink-0 place-items-center rounded-full bg-mint text-navy transition-transform duration-150 ease-soft active:scale-[0.94] disabled:opacity-50"
        >
          <SendHorizontal aria-hidden="true" size={22} />
        </button>
      </form>
    </div>
  );
}

function Bubble({ message }: { message: ChatMessage }) {
  const mine = message.role === "user";
  const time = timeLabel(message.at);
  return (
    <li
      className={cn(
        "flex animate-rise",
        mine ? "justify-end" : "justify-start",
      )}
    >
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-3 py-2 break-words whitespace-pre-line text-navy shadow-sm",
          mine ? "rounded-tr-none bg-mint-200" : "rounded-tl-none bg-white",
        )}
      >
        <span className="sr-only">{mine ? "Toi : " : "Radar : "}</span>
        {message.role === "assistant"
          ? chatSegments(message.content.text).map((segment, i) =>
              segment.style === "bold" ? (
                <strong key={i}>{segment.text}</strong>
              ) : segment.style === "italic" ? (
                <em key={i}>{segment.text}</em>
              ) : (
                segment.text
              ),
            )
          : message.content.text}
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
        {time ? (
          <span className="mt-0.5 block text-right text-[12px] leading-none text-muted">
            {time}
          </span>
        ) : null}
      </div>
    </li>
  );
}

const STARTER_CLASS =
  "flex min-h-14 w-full items-center gap-3 rounded-card border border-line bg-white px-4 py-2 text-left transition-transform duration-150 ease-soft hover:border-navy active:scale-[0.98]";

/** One proposed action: a page to open, a message to send, or a message to finish. */
function StarterButton({
  starter,
  onPrompt,
  onDraft,
}: {
  starter: Starter;
  onPrompt: (text: string) => void;
  onDraft: (text: string) => void;
}) {
  const body = (
    <>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-semibold text-navy">{starter.label}</span>
        {starter.hint ? (
          <span className="truncate text-sm text-muted">{starter.hint}</span>
        ) : null}
      </span>
      <ChevronRight
        aria-hidden="true"
        size={18}
        className="shrink-0 text-muted"
      />
    </>
  );
  if (starter.kind === "link")
    return (
      <Link href={starter.href} className={STARTER_CLASS}>
        {body}
      </Link>
    );
  return (
    <button
      type="button"
      onClick={() =>
        starter.kind === "prompt"
          ? onPrompt(starter.text)
          : onDraft(starter.text)
      }
      className={STARTER_CLASS}
    >
      {body}
    </button>
  );
}
