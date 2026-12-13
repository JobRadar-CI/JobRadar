"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { fcfa } from "@/lib/payments/billing";
import {
  PAYWALL,
  passHref,
  type PaywallContext,
  type SheetOffer,
} from "@/lib/payments/paywall";
import { cn } from "@/lib/ui/cn";

const noop = () => () => {};

/**
 * Bottom sheet shown when a free limit is reached (M1): the reason, the passes, and
 * "Plus tard". After paying, the user comes back to `depuis`.
 */
export function UpgradeSheet({
  context,
  offers,
  depuis,
  onClose,
}: {
  context: PaywallContext;
  offers: SheetOffer[];
  depuis: string;
  onClose?: () => void;
}) {
  const [open, setOpen] = useState(true);
  // Rendered on <body>: the page content is a stacking context below the tab bar.
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const dialog = useRef<HTMLDivElement>(null);
  const close = () => {
    setOpen(false);
    onClose?.();
  };
  useEffect(() => {
    if (!open) return;
    dialog.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  if (!open || !mounted) return null;
  const text = PAYWALL[context];
  const paid = offers.filter((o) => o.amountFcfa > 0);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center">
      <button
        type="button"
        aria-label="Fermer"
        tabIndex={-1}
        onClick={close}
        className="absolute inset-0 animate-page-in bg-navy/50"
      />
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="upgrade-title"
        tabIndex={-1}
        className="relative w-full max-w-lg animate-rise rounded-t-[24px] bg-white px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl outline-none lg:rounded-[24px]"
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line lg:hidden"
        />
        <button
          type="button"
          onClick={close}
          aria-label="Fermer"
          className="absolute top-3 right-3 grid size-11 place-items-center rounded-full text-navy hover:bg-bg"
        >
          <X aria-hidden="true" size={22} />
        </button>
        <p className="text-sm font-bold tracking-[0.14em] text-mint-600 uppercase">
          JobRadar Premium
        </p>
        <h2
          id="upgrade-title"
          className="mt-1 pr-10 font-display text-xl leading-tight font-extrabold text-navy"
        >
          {text.title}
        </h2>
        <p className="mt-2 text-muted">{text.text}</p>
        <ul className="mt-4 flex flex-col gap-3">
          {paid.map((o) => (
            <li key={o.code}>
              <Link
                href={passHref(context, depuis, o.code)}
                className={cn(
                  "relative flex items-center justify-between gap-3 rounded-card border-2 p-4 transition-transform duration-150 ease-soft active:scale-[0.99]",
                  o.highlight ? "border-navy" : "border-line",
                )}
              >
                {o.highlight ? (
                  <span className="absolute -top-3 left-4 rounded-full bg-mint px-3 py-0.5 text-sm font-bold text-navy">
                    Le plus choisi
                  </span>
                ) : null}
                <span className="min-w-0">
                  <span className="block font-bold text-navy">{o.name}</span>
                  {o.tagline ? (
                    <span className="block text-sm text-muted">
                      {o.tagline}
                    </span>
                  ) : null}
                </span>
                <span className="shrink-0 font-display text-xl font-extrabold text-navy tabular-nums">
                  {fcfa(o.amountFcfa)} <span className="text-sm">FCFA</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href={passHref(context, depuis)}
          className={buttonClasses("primary", "md", "mt-4 w-full")}
        >
          Voir les pass
        </Link>
        <button
          type="button"
          onClick={close}
          className="mt-1 inline-flex min-h-11 w-full items-center justify-center font-semibold text-navy"
        >
          Plus tard
        </button>
      </div>
    </div>,
    document.body,
  );
}
