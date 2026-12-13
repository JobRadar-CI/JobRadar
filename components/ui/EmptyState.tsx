import type { ReactNode } from "react";
import { RadarMark } from "./Logo";

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="flex flex-col items-center gap-3 rounded-card border border-line bg-white px-6 py-10 text-center">
      <RadarMark size={48} />
      <h2 className="font-display text-xl font-bold text-navy">{title}</h2>
      {children ? <div className="max-w-sm text-muted">{children}</div> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </section>
  );
}
