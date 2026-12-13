import { NextResponse } from "next/server";
import { paymentProvider } from "@/lib/payments";
import { processNotification } from "@/lib/payments/webhook";
import { createServiceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";

/**
 * Mobile Money notification (CLAUDE.md §12): signature checked, transaction checked
 * again with the provider, pass activated once. Logs carry no personal data.
 */
export async function POST(request: Request) {
  const provider = paymentProvider();
  const db = createServiceClient();
  if (!provider || !db) {
    return NextResponse.json({ error: "not configured" }, { status: 503 });
  }
  const parsed = await provider.parseWebhook(request);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: "invalid notification" },
      { status: 401 },
    );
  }
  try {
    const outcome = await processNotification(provider, db, parsed.providerRef);
    console.info(`[payments] provider=${provider.name} outcome=${outcome}`);
    return NextResponse.json({ ok: true, outcome });
  } catch (error) {
    console.warn(
      `[payments] failed: ${error instanceof Error ? error.message.slice(0, 200) : "unknown"}`,
    );
    // 500 lets the provider retry; processing is idempotent.
    return NextResponse.json({ error: "processing failed" }, { status: 500 });
  }
}
