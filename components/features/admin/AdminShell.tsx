"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Bell,
  Briefcase,
  Building2,
  CreditCard,
  Download,
  FileText,
  History,
  Hourglass,
  LayoutDashboard,
  Mail,
  Megaphone,
  Menu,
  Quote,
  Server,
  Settings,
  ShieldCheck,
  Tags,
  UserCog,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  promptInstall,
  useInstallState,
} from "@/components/features/pwa/install-store";
import { ThemeChoice } from "@/components/features/theme/ThemeSwitch";
import { RadarMark } from "@/components/ui/Logo";
import { cn } from "@/lib/ui/cn";

type Item = { href: string; label: string };

const ICONS: Record<string, LucideIcon> = {
  "/admin": LayoutDashboard,
  "/admin/utilisateurs": Users,
  "/admin/offres": Briefcase,
  "/admin/entreprises": Building2,
  "/admin/messages": Mail,
  "/admin/temoignages": Quote,
  "/admin/paiements": CreditCard,
  "/admin/formules": Tags,
  "/admin/modeles-cv": FileText,
  "/admin/liste-attente": Hourglass,
  "/admin/annonces": Megaphone,
  "/admin/notifications": Bell,
  "/admin/conformite": ShieldCheck,
  "/admin/journal": History,
  "/admin/systeme": Server,
  "/admin/equipe": UserCog,
  "/admin/parametres": Settings,
};

/**
 * Frame of the back-office: a fixed side menu on computers, a drawer that swings in on
 * phones, and the button that installs it as an app.
 */
export function AdminShell({
  nav,
  role,
  children,
}: {
  nav: Item[];
  role: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLDivElement>(null);
  const { canPrompt, standalone } = useInstallState();
  const current = nav.find((i) =>
    i.href === "/admin" ? pathname === i.href : pathname.startsWith(i.href),
  );

  useEffect(() => {
    if (!open) return;
    drawer.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      opener.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const menu = (
    <div className="flex h-full flex-col gap-2 p-3">
      <Link
        href="/admin"
        onClick={() => setOpen(false)}
        className="flex items-center gap-3 px-2 py-2 font-display text-lg font-bold text-navy"
      >
        <RadarMark size={36} />
        Back-office
      </Link>
      <span className="mx-2 w-fit rounded-full border border-line px-3 py-1 text-sm text-mint-600">
        {role}
      </span>
      <nav
        aria-label="Back-office"
        className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto"
      >
        {nav.map((item, i) => {
          const Icon = ICONS[item.href] ?? LayoutDashboard;
          const active = item === current;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              aria-current={active ? "page" : undefined}
              style={{ animationDelay: `${i * 25}ms` }}
              className={cn(
                "admin-item flex min-h-11 shrink-0 items-center gap-3 rounded-2xl px-3 text-[15px] font-semibold transition-colors",
                active
                  ? "admin-active text-mint-600"
                  : "text-muted hover:bg-navy/5 hover:text-navy",
              )}
            >
              <Icon aria-hidden="true" size={20} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="flex shrink-0 flex-col gap-1 pt-2">
        <ThemeChoice />
        {canPrompt && !standalone ? (
          <button
            type="button"
            onClick={() => void promptInstall()}
            className="flex min-h-11 items-center gap-3 rounded-2xl border border-line px-3 text-[15px] font-bold text-navy"
          >
            <Download aria-hidden="true" size={20} />
            Installer l’application
          </button>
        ) : null}
        <Link
          href="/accueil"
          className="flex min-h-11 items-center gap-3 rounded-2xl px-3 text-[15px] font-semibold text-muted hover:text-navy"
        >
          <ArrowLeft aria-hidden="true" size={20} />
          Retour à l’application
        </Link>
      </div>
    </div>
  );

  return (
    <div className="admin-theme min-h-dvh bg-bg text-navy lg:pl-64">
      <aside className="admin-panel fixed inset-y-0 left-0 hidden w-64 border-r border-line lg:block">
        {menu}
      </aside>

      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-bg/90 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 backdrop-blur lg:hidden">
        <button
          ref={opener}
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Ouvrir le menu"
          aria-expanded={open}
          className="grid size-11 place-items-center rounded-2xl border border-line"
        >
          <Menu aria-hidden="true" size={22} />
        </button>
        <span className="font-display text-lg font-bold">
          {current?.label ?? "Back-office"}
        </span>
      </header>

      {open ? (
        <div className="fixed inset-0 z-50 [perspective:1400px] lg:hidden">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Fermer le menu"
            onClick={() => setOpen(false)}
            className="admin-veil absolute inset-0 bg-black/60"
          />
          <div
            ref={drawer}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="admin-drawer admin-panel relative h-full w-[82%] max-w-xs border-r border-line shadow-2xl outline-none"
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fermer le menu"
              className="absolute top-3 right-3 grid size-11 place-items-center rounded-full text-muted"
            >
              <X aria-hidden="true" size={22} />
            </button>
            {menu}
          </div>
        </div>
      ) : null}

      <main className="mx-auto flex max-w-6xl animate-page-in flex-col gap-6 px-4 py-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
