import { Card } from "@/components/ui/Card";

/** Shown on profile screens to visitors of the shared demo account. */
export function DemoReadOnly() {
  return (
    <Card tone="tip" role="note">
      <p className="text-navy">
        <strong>Mode démo :</strong> tu peux tout regarder, mais les
        modifications ne sont pas enregistrées. Crée ton compte pour remplir ton
        propre profil.
      </p>
    </Card>
  );
}
