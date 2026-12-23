"use client";

import { useEffect, useState } from "react";

const number = (v: number) => v.toLocaleString("fr-FR");
const dayLabel = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

/** A figure that counts up when the page opens. */
export function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(id);
    }
    let frame = 0;
    const start = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / 700);
      setShown(Math.round(value * (1 - (1 - k) ** 3)));
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{number(shown)}</>;
}

/**
 * One measure per day: an area for money and sign-ups, bars for counts. Touch or
 * hover a day to read it; the same figures are in a table for screen readers.
 */
export function DayChart({
  title,
  unit,
  kind,
  data,
}: {
  title: string;
  unit: string;
  kind: "area" | "bars";
  data: { day: string; value: number }[];
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const total = data.reduce((t, d) => t + d.value, 0);
  const max = Math.max(1, ...data.map((d) => d.value));
  const n = data.length;
  const x = (i: number) => (n === 1 ? 50 : (i / (n - 1)) * 100);
  const y = (v: number) => 38 - (v / max) * 34;
  const line = data.map((d, i) => `${x(i)},${y(d.value)}`).join(" L ");
  const point = picked === null ? null : data[picked];
  const area = kind === "area" && n > 1;
  return (
    <figure className="admin-card flex flex-col gap-3 p-4">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="font-bold text-navy">{title}</span>
        <span className="text-sm text-muted tabular-nums">
          {point
            ? `${dayLabel(point.day)} : ${number(point.value)}${unit}`
            : `${number(total)}${unit}`}
        </span>
      </figcaption>
      <div
        aria-hidden="true"
        className="relative h-36 border-b border-line"
        onPointerLeave={() => setPicked(null)}
      >
        {area ? (
          <svg
            viewBox="0 0 100 38"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
          >
            <path
              d={`M ${line} L 100,38 L 0,38 Z`}
              fill="color-mix(in srgb, var(--color-mint-600) 18%, transparent)"
            />
            <path
              d={`M ${line}`}
              fill="none"
              stroke="var(--color-mint-600)"
              strokeWidth={2}
              vectorEffect="non-scaling-stroke"
              className="admin-line"
            />
          </svg>
        ) : null}
        <div className="absolute inset-0 flex items-end gap-[2px]">
          {data.map((d, i) => (
            <div
              key={d.day}
              className="relative flex h-full flex-1 items-end justify-center"
              onPointerEnter={() => setPicked(i)}
              onPointerDown={() => setPicked(i)}
            >
              {area ? (
                picked === i ? (
                  <span className="absolute inset-y-0 w-px bg-line" />
                ) : null
              ) : (
                <span
                  className="admin-bar w-full max-w-10 rounded-t-[4px]"
                  style={{
                    height: `${(d.value / max) * 90}%`,
                    minHeight: d.value ? 4 : 0,
                    background:
                      picked === i
                        ? "var(--color-navy)"
                        : "var(--color-mint-600)",
                  }}
                />
              )}
            </div>
          ))}
        </div>
      </div>
      <div
        aria-hidden="true"
        className="flex justify-between text-xs text-muted"
      >
        <span>{data[0] ? dayLabel(data[0].day) : ""}</span>
        <span>{n > 1 ? dayLabel(data[n - 1]!.day) : ""}</span>
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.day}>
              <th scope="row">{dayLabel(d.day)}</th>
              <td>{d.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
