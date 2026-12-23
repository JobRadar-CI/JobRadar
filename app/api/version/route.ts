import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** The version now online, so an open page can see that it is out of date. */
export function GET() {
  return NextResponse.json(
    { version: process.env.NEXT_PUBLIC_APP_VERSION ?? "dev" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
