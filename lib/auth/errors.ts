/** Turns Supabase Auth errors into short French messages (never shows raw errors). */
export function authErrorMessage(error: {
  code?: string;
  status?: number;
  message?: string;
}): string {
  const code = error.code ?? "";
  // Code and status only: never the message, which can contain the e-mail or phone.
  console.warn(
    `[auth] error code=${code || "none"} status=${error.status ?? "none"}`,
  );
  if (error.status === 429 || code.includes("rate_limit")) {
    return "Trop de demandes. Patiente une minute puis réessaie.";
  }
  switch (code) {
    case "otp_disabled":
    case "signup_disabled":
    case "user_not_found":
      return "Aucun compte ne correspond. Crée ton compte en quelques secondes.";
    case "otp_expired":
      return "Ce code n’est pas bon ou a expiré. Demande un nouveau code.";
    case "email_address_invalid":
      return "Cette adresse e-mail n’est pas acceptée. Vérifie-la ou utilise une autre adresse.";
    case "email_address_not_authorized":
      return "L’envoi d’e-mails est encore limité pendant les tests. Réessaie plus tard.";
    case "phone_provider_disabled":
    case "sms_send_failed":
      return "L’envoi de SMS n’est pas encore disponible. Utilise ton adresse e-mail.";
    default:
      return "Un problème est survenu. Réessaie dans un instant.";
  }
}
