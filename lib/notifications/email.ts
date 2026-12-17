import { Resend } from "resend";

/**
 * E-mail sending (CLAUDE.md §3: Resend), chosen by EMAIL_PROVIDER:
 * - "demo" (default): sends nothing and logs no address;
 * - "resend": real sending through the Resend API, needs RESEND_API_KEY.
 * Senders never throw: a failure returns "error" so the hourly cron keeps going.
 * Logs carry no address, subject or key, only the error code.
 */
export type EmailMessage = { to: string; subject: string; text: string };

export interface EmailSender {
  name: string;
  send(message: EmailMessage): Promise<"sent" | "error">;
}

export const EMAIL_FROM = "Radar JobRadar <notifications@jobradar-ci.app>";

export const demoEmailSender: EmailSender = {
  name: "demo",
  async send(message) {
    console.info(
      `[email] demo: not sent (subject length ${message.subject.length})`,
    );
    return "sent";
  },
};

/** The part of the Resend client this adapter uses (replaceable in tests). */
export type ResendLike = {
  emails: {
    send(payload: {
      from: string;
      to: string;
      subject: string;
      text: string;
    }): Promise<{
      data: { id: string } | null;
      error: { name: string; statusCode: number | null } | null;
    }>;
  };
};

export function resendEmailSender(client: ResendLike): EmailSender {
  return {
    name: "resend",
    async send(message) {
      try {
        const { error } = await client.emails.send({
          from: EMAIL_FROM,
          to: message.to,
          subject: message.subject,
          text: message.text,
        });
        if (error) {
          console.warn(
            `[email] resend: not sent (${error.name}, ${error.statusCode ?? "no status"})`,
          );
          return "error";
        }
        return "sent";
      } catch (err) {
        console.warn(
          `[email] resend: request failed (${err instanceof Error ? err.name : "unknown"})`,
        );
        return "error";
      }
    },
  };
}

export function emailSender(
  env: Record<string, string | undefined> = process.env,
): EmailSender | null {
  const name = (env.EMAIL_PROVIDER?.trim() || "demo").toLowerCase();
  if (name === "demo") return demoEmailSender;
  if (name === "resend") {
    const key = env.RESEND_API_KEY?.trim();
    return key ? resendEmailSender(new Resend(key)) : null;
  }
  return null;
}
