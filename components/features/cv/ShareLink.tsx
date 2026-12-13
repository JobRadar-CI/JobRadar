"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";

/** The share link with "Copier" and "Envoyer sur WhatsApp" (the user sends it themself). */
export function ShareLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const message = `Voici mon CV : ${url}`;
  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-navy">Ton lien</span>
        <input
          readOnly
          value={url}
          onFocus={(e) => e.currentTarget.select()}
          className="min-h-12 rounded-field border border-line bg-bg px-4 text-base text-navy"
        />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
              setTimeout(() => setCopied(false), 2500);
            } catch {
              setCopied(false);
            }
          }}
          className={buttonClasses("secondary", "md")}
        >
          {copied ? (
            <Check aria-hidden="true" size={18} />
          ) : (
            <Copy aria-hidden="true" size={18} />
          )}
          {copied ? "Copié" : "Copier"}
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClasses("primary", "md")}
        >
          <MessageCircle aria-hidden="true" size={18} />
          WhatsApp
        </a>
      </div>
      <p aria-live="polite" className="sr-only">
        {copied ? "Lien copié" : ""}
      </p>
    </div>
  );
}
