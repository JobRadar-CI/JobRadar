import { SubmitButton } from "@/components/ui/SubmitButton";
import { startRecruiterDemoAction } from "@/lib/demo/actions";
import { demoRecruiterAccount } from "@/lib/demo/config";

/** "Visiter l’espace recruteur en démo": fictional company, offers and candidates. */
export function RecruiterDemoButton({ className }: { className?: string }) {
  if (!demoRecruiterAccount()) return null;
  return (
    <form action={startRecruiterDemoAction} className={className}>
      <SubmitButton
        variant="secondary"
        className="w-full"
        pendingLabel="Ouverture de la démo…"
      >
        Visiter l’espace recruteur en démo
      </SubmitButton>
      <p className="mt-2 text-center text-sm text-muted">
        Une entreprise fictive avec ses offres et ses candidats.
      </p>
    </form>
  );
}
