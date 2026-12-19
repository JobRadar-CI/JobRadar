import { NextResponse } from "next/server";
import { paymentProvider } from "@/lib/payments";
import { webhookKeyMatches } from "@/lib/payments/signature";
import { processNotification } from "@/lib/payments/webhook";
import { createServiceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";

/**
 * Mobile Money notification (CLAUDE.md §12). The notification is only a hint: the
 * transaction is checked again with the provider (status, reference, origin,
 * amount) and the pass is activated once. Logs carry no personal data.
 */
export async function POST(request: Request) {
  const provider = paymentProvider();
  const db = createServiceClient();
  if (!provider || !db) {
    return NextResponse.json({ error: "not configured" }, { status: 503 });
  }
  // Extra filter: the notification URL we gave the provider carries a secret key.
  const key = new URL(request.url).searchParams.get("cle");
  if (!webhookKeyMatches(key)) {
    return NextResponse.json(
      { error: "invalid notification" },
      { status: 401 },
    );
  }
  const parsed = await provider.parseWebhook(request);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: "invalid notification" },
      { status: 400 },
    );
  }
  try {
    const outcome = await processNotification(provider, db, parsed.lookup, {
      cancelled: parsed.cancelled,
    });
    const log =
      outcome === "untrusted" ||
      outcome === "amount_mismatch" ||
      outcome === "unknown"
        ? console.warn
        : console.info;
    log(`[payments] provider=${provider.name} outcome=${outcome}`);
    return NextResponse.json({ ok: true, outcome });
  } catch (error) {
    console.warn(
      `[payments] failed: ${error instanceof Error ? error.message.slice(0, 200) : "unknown"}`,
    );
    // 500 lets the provider retry; processing is idempotent.
    return NextResponse.json({ error: "processing failed" }, { status: 500 });
  }
}
