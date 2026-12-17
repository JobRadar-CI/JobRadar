import { ButtonLink } from "@/components/ui/Button";
import { SIGNUPS_CLOSED } from "@/lib/flags";

/** Shown instead of a sign-up form while sign-ups are closed in the back-office. */
export function SignupsClosed() {
  return (
    <div
      role="status"
      className="mx-auto flex max-w-md flex-col items-start gap-4 px-4 py-8"
    >
      <p className="font-display text-xl font-bold text-navy">
        {SIGNUPS_CLOSED}
      </p>
      <p className="text-base text-navy/80">
        Tu as déjà un compte ? Tu peux toujours te connecter.
      </p>
      <ButtonLink href="/connexion" variant="primary">
        Me connecter
      </ButtonLink>
    </div>
  );
}
