import Link from "next/link";
import { DEMO_NOTICE } from "@/lib/demo/config";
import { isDemoSession } from "@/lib/demo/session";

/** Shown on every signed-in page of the shared demo account. */
export async function DemoBanner() {
  if (!(await isDemoSession())) return null;
  return (
    <div
      role="note"
      className="border-b border-warn bg-warn-50 px-4 py-2 text-center text-sm text-navy"
    >
      {DEMO_NOTICE}{" "}
      <Link href="/inscription" className="font-bold underline">
        Créer mon compte
      </Link>
    </div>
  );
}
