import { NextResponse } from "next/server";

/** The back-office installs as its own app, next to JobRadar. */
export function GET() {
  return NextResponse.json(
    {
      id: "/admin",
      name: "JobRadar Admin",
      short_name: "JR Admin",
      lang: "fr-CI",
      start_url: "/admin",
      scope: "/admin",
      display: "standalone",
      background_color: "#050d1a",
      theme_color: "#050d1a",
      icons: [192, 512].flatMap((size) => [
        {
          src: `/icons/icon-${size}.png`,
          sizes: `${size}x${size}`,
          type: "image/png",
          purpose: "any",
        },
        {
          src: `/icons/icon-maskable-${size}.png`,
          sizes: `${size}x${size}`,
          type: "image/png",
          purpose: "maskable",
        },
      ]),
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
