"use client";

import { GripVertical } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { move } from "@/lib/cv/content";
import { cn } from "@/lib/ui/cn";

/**
 * A list reordered by dragging its handle, with a finger or a mouse (pointer events:
 * HTML drag and drop does not work on Android). The move buttons of each row stay
 * available for the keyboard and screen readers.
 */
export function Sortable<T>({
  items,
  keyOf,
  onMove,
  label,
  renderItem,
  className,
}: {
  items: readonly T[];
  keyOf: (item: T, index: number) => string;
  onMove: (from: number, to: number) => void;
  /** Name of an item, for the handle's label. */
  label: (item: T, index: number) => string;
  renderItem: (item: T, index: number, handle: ReactNode) => ReactNode;
  className?: string;
}) {
  const list = useRef<HTMLOListElement>(null);
  const [drag, setDrag] = useState<{
    from: number;
    to: number;
    dy: number;
  } | null>(null);
  const start = useRef({ y: 0, heights: [] as number[] });

  const targetIndex = (from: number, dy: number) => {
    const heights = start.current.heights;
    let to = from;
    let offset = dy;
    while (
      offset > 0 &&
      to < heights.length - 1 &&
      offset > heights[to + 1]! / 2
    ) {
      offset -= heights[to + 1]!;
      to++;
    }
    while (offset < 0 && to > 0 && -offset > heights[to - 1]! / 2) {
      offset += heights[to - 1]!;
      to--;
    }
    return to;
  };

  const shown = drag ? move(items, drag.from, drag.to) : items;

  return (
    <ol ref={list} className={cn("flex flex-col gap-2", className)}>
      {shown.map((item, i) => {
        const original = drag ? items.indexOf(item) : i;
        const dragging = drag?.from === original;
        const handle = (
          <span
            role="presentation"
            title={`Glisser pour déplacer ${label(item, original)}`}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              const rows = [...(list.current?.children ?? [])] as HTMLElement[];
              const gap = 8;
              start.current = {
                y: e.clientY,
                heights: rows.map(
                  (r) => r.getBoundingClientRect().height + gap,
                ),
              };
              setDrag({ from: original, to: original, dy: 0 });
            }}
            onPointerMove={(e) => {
              if (!drag) return;
              const dy = e.clientY - start.current.y;
              setDrag({ ...drag, dy, to: targetIndex(drag.from, dy) });
            }}
            onPointerUp={() => {
              if (drag && drag.to !== drag.from) onMove(drag.from, drag.to);
              setDrag(null);
            }}
            onPointerCancel={() => setDrag(null)}
            className="grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-full text-muted hover:bg-bg active:cursor-grabbing"
          >
            <GripVertical aria-hidden="true" size={20} />
          </span>
        );
        return (
          <li
            key={keyOf(item, original)}
            className={cn(
              "transition-shadow",
              dragging && "relative z-10 rounded-[14px] shadow-lg",
            )}
          >
            {renderItem(item, original, handle)}
          </li>
        );
      })}
    </ol>
  );
}
