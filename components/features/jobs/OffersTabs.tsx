import Link from "next/link";
import { cn } from "@/lib/ui/cn";

/** "Pour toi" (catalogue) / "Mes offres externes" (offers the user added). */
export function OffersTabs({ current }: { current: "catalogue" | "externes" }) {
  const tabs = [
    { key: "catalogue", label: "Offres", href: "/offres" },
    { key: "externes", label: "Mes offres externes", href: "/offres/externes" },
  ] as const;
  return (
    <nav
      aria-label="Type d’offres"
      className="grid grid-cols-2 gap-1 rounded-full bg-white p-1 ring-1 ring-line"
    >
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          aria-current={current === tab.key ? "page" : undefined}
          className={cn(
            "flex min-h-11 items-center justify-center rounded-full px-3 text-center text-[15px] leading-tight font-semibold transition-colors duration-150",
            current === tab.key
              ? "bg-navy text-white"
              : "text-navy hover:bg-bg",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
