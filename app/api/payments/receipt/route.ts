import { NextResponse, type NextRequest } from "next/server";
import { renderReceiptPdf, receiptNumber } from "@/lib/payments/receipt";
import { OPERATORS } from "@/lib/payments/types";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 30;

/** PDF receipt of one of the user's paid payments (`?ref=`). */
export async function GET(request: NextRequest) {
  const ref = request.nextUrl.searchParams.get("ref") ?? "";
  if (!/^JR[0-9A-F]{20}$/.test(ref))
    return NextResponse.json({ error: "Reçu introuvable." }, { status: 404 });
  const supabase = await createClient();
  if (!supabase)
    return NextResponse.json(
      { error: "Service indisponible." },
      { status: 503 },
    );
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId)
    return NextResponse.json({ error: "Reconnecte-toi." }, { status: 401 });

  // RLS: only the user's own payment is visible.
  const [{ data: payment }, { data: profile }] = await Promise.all([
    supabase
      .from("payments")
      .select(
        "provider_ref, amount_fcfa, operator, status, paid_at, receipt_number, plans(name, duration_days)",
      )
      .eq("provider_ref", ref)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("full_name")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);
  if (
    !payment ||
    payment.status !== "paid" ||
    !payment.receipt_number ||
    !payment.paid_at
  )
    return NextResponse.json({ error: "Reçu introuvable." }, { status: 404 });

  const plan = payment.plans as {
    name: string;
    duration_days: number | null;
  } | null;
  const pdf = await renderReceiptPdf({
    number: payment.receipt_number,
    paidAt: new Date(payment.paid_at),
    planName: plan?.name ?? "Pass",
    durationDays: plan?.duration_days ?? null,
    operator:
      OPERATORS.find((o) => o.id === payment.operator)?.label ?? "Mobile Money",
    amountFcfa: payment.amount_fcfa,
    reference: payment.provider_ref,
    customer:
      profile?.full_name ??
      (typeof claims.claims.email === "string" ? claims.claims.email : null),
  });
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="recu-${receiptNumber(payment.receipt_number)}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
