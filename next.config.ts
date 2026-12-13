import type { NextConfig } from "next";
import { contentSecurityPolicy, securityHeaders } from "./lib/security/headers";

const nextConfig: NextConfig = {
  // pdf-parse loads pdf.js and its worker at runtime; react-pdf loads fonts and yoga
  // at runtime too: keep them out of the server bundle.
  serverExternalPackages: [
    "pdf-parse",
    "pdfjs-dist",
    "mammoth",
    "@react-pdf/renderer",
  ],
  // The CV PDF embeds these font files, read from disk at render time.
  outputFileTracingIncludes: {
    "/api/cv/pdf": [
      "./node_modules/@fontsource/inter/files/inter-latin-400-normal.woff",
      "./node_modules/@fontsource/inter/files/inter-latin-700-normal.woff",
      "./node_modules/@fontsource/poppins/files/poppins-latin-700-normal.woff",
    ],
  },
  poweredByHeader: false,
  async headers() {
    const dev = process.env.NODE_ENV !== "production";
    return [
      // Security headers everywhere (CLAUDE.md §15).
      { source: "/:path*", headers: securityHeaders(dev) },
      // The old demo loads its fonts from Google Fonts: allowed there only.
      {
        source: "/demo/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: contentSecurityPolicy({
              dev,
              extraStyle: ["https://fonts.googleapis.com"],
              extraFont: ["https://fonts.gstatic.com"],
            }),
          },
        ],
      },
      // The service worker must always be fetched fresh, or phones keep an old version.
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
