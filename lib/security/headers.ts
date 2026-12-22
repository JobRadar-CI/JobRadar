/**
 * Security headers (CLAUDE.md §15), applied to every response by next.config.ts.
 * Scripts need 'unsafe-inline' because Next.js inlines its startup data; everything
 * else is limited to JobRadar itself and Supabase (files, sign-in).
 */
export function contentSecurityPolicy({
  dev,
  extraStyle = [],
  extraFont = [],
}: {
  dev: boolean;
  extraStyle?: string[];
  extraFont?: string[];
}): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      ...(dev ? ["'unsafe-eval'"] : []),
    ],
    "style-src": ["'self'", "'unsafe-inline'", ...extraStyle],
    "img-src": ["'self'", "data:", "blob:", "https://*.supabase.co"],
    "font-src": ["'self'", "data:", ...extraFont],
    "connect-src": [
      "'self'",
      "https://*.supabase.co",
      "wss://*.supabase.co",
      ...(dev ? ["ws:"] : []),
    ],
    "frame-src": ["'self'", "https://*.supabase.co"],
    "worker-src": ["'self'"],
    "manifest-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    // MoneyFusion: the pass form ends on its secure payment page (redirect).
    "form-action": ["'self'", "https://*.moneyfusion.net"],
    "frame-ancestors": ["'none'"],
  };
  const policy = Object.entries(directives)
    .map(([key, values]) => `${key} ${values.join(" ")}`)
    .join("; ");
  return dev ? policy : `${policy}; upgrade-insecure-requests`;
}

export function securityHeaders(dev: boolean) {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy({ dev }) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    {
      key: "Permissions-Policy",
      value:
        "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
    },
    ...(dev
      ? []
      : [
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ]),
  ];
}
