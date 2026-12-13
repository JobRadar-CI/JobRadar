/** Small radar with a sweeping needle, shown while something is being checked. */
export function RadarPulse({ size = 120 }: { size?: number }) {
  return (
    <div
      aria-hidden="true"
      className="relative grid place-items-center rounded-full bg-navy"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full">
        <circle
          cx="50"
          cy="50"
          r="40"
          fill="none"
          stroke="#27D9A0"
          strokeOpacity="0.35"
          strokeWidth="2"
        />
        <circle
          cx="50"
          cy="50"
          r="27"
          fill="none"
          stroke="#27D9A0"
          strokeOpacity="0.5"
          strokeWidth="2"
        />
        <circle
          cx="50"
          cy="50"
          r="14"
          fill="none"
          stroke="#27D9A0"
          strokeOpacity="0.7"
          strokeWidth="2"
        />
      </svg>
      <svg
        viewBox="0 0 100 100"
        className="absolute inset-0 size-full animate-sweep motion-reduce:animate-none"
      >
        <defs>
          <linearGradient id="radar-beam" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#27D9A0" stopOpacity="0" />
            <stop offset="1" stopColor="#27D9A0" stopOpacity="0.55" />
          </linearGradient>
        </defs>
        <path d="M50 50 L50 8 A42 42 0 0 1 86 29 Z" fill="url(#radar-beam)" />
        <line
          x1="50"
          y1="50"
          x2="50"
          y2="8"
          stroke="#27D9A0"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <span className="relative size-3 rounded-full bg-white" />
    </div>
  );
}
