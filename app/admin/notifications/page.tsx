import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { complianceSchema } from "@/lib/admin/compliance-stats";
import { requireStaff } from "@/lib/admin/guard";
import { emailSender } from "@/lib/notifications/email";
import { pushConfig } from "@/lib/notifications/push";

export const metadata: Metadata = { title: "Notifications" };

/**
 * M10 · Notifications and e-mails (admins only): whether each channel is switched on,
 * who accepted them, what was sent this week. Sending is automatic (cron route); the
 * back-office never sends a message itself.
 */
export default async function AdminNotifications() {
  const s = await requireStaff("notifications");
  const { data: raw } = await s.db.rpc("admin_compliance");
  const c = complianceSchema.safeParse(raw);
  const pushOn = pushConfig() !== null;
  const emailOn = emailSender() !== null;

  return (
    <>
      <h1 className="font-display text-3xl font-extrabold text-navy">
        Notifications et e-mails
      </h1>
      <section aria-label="Canaux" className="grid gap-3 sm:grid-cols-2">
        <Channel
          name="Notifications push"
          on={pushOn}
          detail="Clés VAPID présentes sur le serveur."
        />
        <Channel
          name="E-mails (Resend)"
          on={emailOn}
          detail="Clé Resend présente sur le serveur. Les e-mails de connexion passent par Supabase."
        />
      </section>
      {!c.success ? (
        <p role="alert" className="text-danger">
          Les chiffres n’ont pas pu être chargés.
        </p>
      ) : (
        <>
          <section
            aria-label="Abonnés"
            className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5"
          >
            <Stat
              label="Personnes abonnées au push"
              value={c.data.push_users}
            />
            <Stat label="Appareils" value={c.data.push_devices} />
            <Stat
              label="Alertes nouvelles offres"
              value={c.data.notify_new_jobs}
            />
            <Stat label="Rappels de relance" value={c.data.notify_reminders} />
            <Stat label="E-mails acceptés" value={c.data.notify_email} />
          </section>
          <Card>
            <h2 className="mb-2 font-display text-xl font-bold text-navy">
              Envoyé ces 7 derniers jours
            </h2>
            <ul className="flex flex-col gap-1 text-navy">
              <li>
                <strong className="tabular-nums">
                  {c.data.matches_notified_7d}
                </strong>{" "}
                alerte(s) de nouvelle offre à 90+
              </li>
              <li>
                <strong className="tabular-nums">
                  {c.data.reminders_sent_7d}
                </strong>{" "}
                rappel(s) de relance
              </li>
            </ul>
            <p className="mt-2 text-sm text-muted">
              Les envois partent automatiquement avec la tâche « Alertes et
              rappels » (voir Système). Les réglages par défaut sont : alertes
              et rappels activés, e-mails désactivés tant que la personne ne les
              accepte pas.
            </p>
          </Card>
        </>
      )}
    </>
  );
}

function Channel({
  name,
  on,
  detail,
}: {
  name: string;
  on: boolean;
  detail: string;
}) {
  return (
    <Card className={on ? "" : "border-warn"}>
      <p className="flex items-center justify-between gap-3 font-bold text-navy">
        {name}
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
            on ? "bg-mint-100 text-mint-700" : "bg-warn-50 text-navy"
          }`}
        >
          {on ? "Actif" : "Désactivé"}
        </span>
      </p>
      <p className="text-sm text-muted">{detail}</p>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-card border border-line bg-white p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="font-display text-2xl font-extrabold text-navy tabular-nums">
        {value}
      </p>
    </div>
  );
}
