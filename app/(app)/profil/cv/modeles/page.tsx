import { redirect } from "next/navigation";

/** The template gallery moved to the CV builder (M3). */
export default function TemplatesPage() {
  redirect("/cv/editer?onglet=modele");
}
