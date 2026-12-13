import type { NextConfig } from "next";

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
};

export default nextConfig;
