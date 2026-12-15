import { demoRecruiterAccount } from "@/lib/demo/config";
import { RecruiterDemoForm } from "./RecruiterDemoForm";

/** "Visiter l’espace recruteur en démo": fictional company, offers and candidates. */
export function RecruiterDemoButton({ className }: { className?: string }) {
  if (!demoRecruiterAccount()) return null;
  return <RecruiterDemoForm className={className} />;
}
