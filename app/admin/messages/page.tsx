import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { setContactStatusAction } from "@/lib/admin/contact-actions";
import { requireStaff } from "@/lib/admin/guard";
import { CONTACT_TOPICS } from "@/lib/help/content";

export const metadata: Metadata = { title: "Messages" };

const STATUS: Record<string, string> = {
  new: "Nouveau",
  read: "Lu",
  closed: "Traité",
};

/** M11 · Messages sent from the public /contact page. */
export default async function AdminMessages({
  searchParams,
}: {
  searchParams: Promise<{ statut?: string }>;
}) {
  const { statut } = await searchParams;
  const s = await requireStaff("messages");
  let query = s.db
    .from("contact_messages")
    .select("id, created_at, name, contact, topic, message, status")
    .order("created_at", { ascending: false })
    .limit(100);
  if (statut && statut in STATUS) query = query.eq("status", statut);
  const { data: rows } = await query;
  const topic = (v: string) =>
    CONTACT_TOPICS.find((t) => t.value === v)?.label ?? v;

  return (
    <>
      <h1 className="font-display text-3xl font-extrabold text-navy">
        Messages de contact
      </h1>
      <nav aria-label="Filtrer par statut" className="flex flex-wrap gap-2">
        {[["", "Tous"], ...Object.entries(STATUS)].map(([value, label]) => (
          <a
            key={value}
            href={value ? `/admin/messages?statut=${value}` : "/admin/messages"}
            aria-current={(statut ?? "") === value ? "page" : undefined}
            className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold text-navy aria-[current=page]:bg-navy aria-[current=page]:text-white"
          >
            {label}
          </a>
        ))}
      </nav>
      {!rows?.length ? (
        <Card>
          <p className="text-muted">Aucun message.</p>
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((m) => (
            <li key={m.id}>
              <Card className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
                  <span className="inline-flex min-h-7 items-center rounded-full bg-blue-50 px-3 font-semibold text-blue">
                    {topic(m.topic)}
                  </span>
                  <span>
                    {new Date(m.created_at).toLocaleString("fr-FR", {
                      dateStyle: "short",
                      timeStyle: "short",
                      timeZone: "Africa/Abidjan",
                    })}
                  </span>
                  <span className="font-semibold text-navy">
                    {STATUS[m.status] ?? m.status}
                  </span>
                </div>
                <p className="font-semibold text-navy">
                  {m.name} · <span className="font-normal">{m.contact}</span>
                </p>
                <p className="whitespace-pre-line text-navy/90">{m.message}</p>
                <div className="flex flex-wrap gap-2">
                  {(["read", "closed", "new"] as const)
                    .filter((st) => st !== m.status)
                    .map((st) => (
                      <form key={st} action={setContactStatusAction}>
                        <input type="hidden" name="id" value={m.id} />
                        <input type="hidden" name="status" value={st} />
                        <button
                          type="submit"
                          className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm font-semibold text-navy hover:bg-bg"
                        >
                          Marquer « {STATUS[st]} »
                        </button>
                      </form>
                    ))}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
