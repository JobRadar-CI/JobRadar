import { z } from "zod";
import { reportError } from "@/lib/observability/report";
import { ipFrom, withinWindow } from "@/lib/security/ip-limit";

const body = z.object({
  where: z.string().max(200),
  name: z.string().max(80),
  message: z.string().max(500),
  digest: z.string().max(64).optional(),
});

/**
 * Browser errors, written to the server logs with personal data removed. No paid
 * service. Always answers 204: an error report must never cause another error.
 */
export async function POST(request: Request) {
  const done = new Response(null, { status: 204 });
  if (!withinWindow(`errors:${ipFrom(request.headers)}`, 10, 600)) return done;
  const text = await request.text().catch(() => "");
  if (text.length > 2000) return done;
  try {
    const { where, name, message, digest } = body.parse(JSON.parse(text));
    const error = Object.assign(new Error(message), { name, digest });
    reportError(error, `browser ${where}`);
  } catch {
    // Unreadable report: ignored.
  }
  return done;
}
