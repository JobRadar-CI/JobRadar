"use client";

import { useEffect, useState } from "react";

/** "4:59" countdown from the payment's creation (operators cancel after a few minutes). */
export function Countdown({
  startedAt,
  seconds = 300,
}: {
  startedAt: string;
  seconds?: number;
}) {
  const end = Date.parse(startedAt) + seconds * 1000;
  const [left, setLeft] = useState(() =>
    Math.max(0, Math.round((end - Date.now()) / 1000)),
  );
  useEffect(() => {
    const id = window.setInterval(
      () => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000))),
      1000,
    );
    return () => window.clearInterval(id);
  }, [end]);
  if (left === 0)
    return <span>Le délai est passé : vérifie le résultat ci-dessous.</span>;
  const m = Math.floor(left / 60);
  const s = String(left % 60).padStart(2, "0");
  return (
    <span>
      Temps restant :{" "}
      <strong className="tabular-nums" aria-hidden="true">
        {m}:{s}
      </strong>
      <span className="sr-only">
        {m} minutes {s} secondes
      </span>
    </span>
  );
}
