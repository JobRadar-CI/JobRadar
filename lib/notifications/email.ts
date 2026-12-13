/**
 * E-mail sending (CLAUDE.md §3: Resend). Only a demo sender for now: it sends nothing
 * and logs no address. The Resend adapter will be written from the official
 * documentation once the key and a sending domain are validated (docs/PROGRESS.md).
 */
export type EmailMessage = { to: string; subject: string; text: string };

export interface EmailSender {
  name: string;
  send(message: EmailMessage): Promise<"sent" | "error">;
}

export const demoEmailSender: EmailSender = {
  name: "demo",
  async send(message) {
    console.info(
      `[email] demo: not sent (subject length ${message.subject.length})`,
    );
    return "sent";
  },
};

const SENDERS: Record<string, EmailSender> = { demo: demoEmailSender };

export function emailSender(
  env: Record<string, string | undefined> = process.env,
): EmailSender | null {
  const name = (env.EMAIL_PROVIDER ?? "demo").trim().toLowerCase();
  return SENDERS[name] ?? null;
}
