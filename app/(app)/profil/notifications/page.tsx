import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { NotificationSettings } from "@/components/features/notifications/NotificationSettings";
import { userSession } from "@/lib/applications/queries";
import { emailSender } from "@/lib/notifications/email";
import { pushConfig } from "@/lib/notifications/push";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const s = await userSession();
  if (!s) redirect("/connexion?next=/profil/notifications");
  const { data: profile } = await s.db
    .from("profiles")
    .select("notify_new_jobs, notify_reminders, notify_email")
    .eq("user_id", s.userId)
    .maybeSingle();
  const sender = emailSender();

  return (
    <>
      <ScreenHeader title="Notifications" backHref="/profil" />
      <div className="flex flex-col gap-4 px-4 pt-5 pb-8">
        <p className="text-muted">
          Radar te prévient seulement quand ça compte : une offre qui te
          correspond vraiment, ou le bon moment pour relancer un recruteur.
        </p>
        <NotificationSettings
          vapidKey={pushConfig()?.publicKey ?? null}
          emailReady={sender !== null && sender.name !== "demo"}
          initial={{
            notify_new_jobs: profile?.notify_new_jobs ?? true,
            notify_reminders: profile?.notify_reminders ?? true,
            notify_email: profile?.notify_email ?? false,
          }}
        />
      </div>
    </>
  );
}
