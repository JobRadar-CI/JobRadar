import type { NextConfig } from "next";
import { contentSecurityPolicy, securityHeaders } from "./lib/security/headers";

// Every font file a PDF may embed (lib/cv/templates/pdf.tsx PDF_FONT_FILES; receipts).
const PDF_FONTS = [
  "./node_modules/@fontsource/inter/files/inter-latin-400-normal.woff",
  "./node_modules/@fontsource/inter/files/inter-latin-700-normal.woff",
  "./node_modules/@fontsource/poppins/files/poppins-latin-700-normal.woff",
  "./node_modules/@fontsource/montserrat/files/montserrat-latin-700-normal.woff",
  "./node_modules/@fontsource/dm-sans/files/dm-sans-latin-400-normal.woff",
  "./node_modules/@fontsource/dm-sans/files/dm-sans-latin-700-normal.woff",
  "./node_modules/@fontsource/playfair-display/files/playfair-display-latin-700-normal.woff",
  "./node_modules/@fontsource/lora/files/lora-latin-400-normal.woff",
  "./node_modules/@fontsource/lora/files/lora-latin-700-normal.woff",
  "./node_modules/@fontsource/merriweather/files/merriweather-latin-700-normal.woff",
  "./node_modules/@fontsource/roboto-slab/files/roboto-slab-latin-700-normal.woff",
];

const nextConfig: NextConfig = {
  // pdf-parse loads pdf.js and its worker at runtime; react-pdf loads fonts and yoga
  // at runtime too: keep them out of the server bundle.
  serverExternalPackages: [
    "pdf-parse",
    "pdfjs-dist",
    "mammoth",
    "@react-pdf/renderer",
  ],
  // The CV PDF embeds these font files, read from disk at render time, on every
  // route that renders one (signed-in download and public shared-CV link).
  outputFileTracingIncludes: {
    "/api/cv/pdf": PDF_FONTS,
    "/cv/*/pdf": PDF_FONTS,
    // CV builder: its server action renders the PDF to count the pages.
    "/cv/editer": PDF_FONTS,
    "/api/payments/receipt": PDF_FONTS,
  },
  poweredByHeader: false,
  // Each deployment registers its own service worker URL, so installed apps see
  // « Nouvelle version disponible » (M14). Not a secret: a short commit id.
  env: {
    NEXT_PUBLIC_APP_VERSION:
      process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 8) ??
      process.env.VERCEL_DEPLOYMENT_ID ??
      "local",
  },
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
