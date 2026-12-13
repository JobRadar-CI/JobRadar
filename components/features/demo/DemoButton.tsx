import { SubmitButton } from "@/components/ui/SubmitButton";
import { startDemoAction } from "@/lib/demo/actions";
import { demoAccount } from "@/lib/demo/config";

/** "Visiter en démo": opens the shared demo account, no e-mail needed. */
export function DemoButton({ className }: { className?: string }) {
  if (!demoAccount()) return null;
  return (
    <form action={startDemoAction} className={className}>
      <SubmitButton
        variant="secondary"
        className="w-full"
        pendingLabel="Ouverture de la démo…"
      >
        Visiter en démo, sans compte
      </SubmitButton>
      <p className="mt-2 text-center text-sm text-muted">
        Un compte fictif déjà rempli, pour tout voir en 2 minutes.
      </p>
    </form>
  );
}
