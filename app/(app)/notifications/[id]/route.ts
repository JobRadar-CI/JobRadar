import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { userSession } from "@/lib/applications/queries";
import { safeInAppUrl } from "@/lib/notifications/center";

export const dynamic = "force-dynamic";

/**
 * Opening a notification (M6): marks it read, then goes to what it is about. Links to
 * this route are plain anchors (no prefetch), so only a real tap marks it read.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const back = NextResponse.redirect(
    new URL("/notifications", request.url),
    303,
  );
  if (!z.uuid().safeParse(id).success) return back;
  const s = await userSession();
  if (!s)
    return NextResponse.redirect(
      new URL("/connexion?next=/notifications", request.url),
      303,
    );
  const { data } = await s.db
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", s.userId)
    .select("url")
    .maybeSingle();
  const target = safeInAppUrl(data?.url);
  return target
    ? NextResponse.redirect(new URL(target, request.url), 303)
    : back;
}
