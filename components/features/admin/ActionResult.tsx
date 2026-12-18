const MESSAGES: Record<string, string> = {
  inconnu:
    "Aucun compte avec cette adresse. La personne doit d’abord s’inscrire.",
  refus: "Action impossible sur ce compte (recruteur, ou ton propre compte).",
  saisie: "Vérifie les champs du formulaire.",
  formule:
    "Formule refusée : le gratuit reste à 0 FCFA, sans durée et actif ; prix et quotas positifs.",
};

/** Result line of a back-office action, read from the URL (?ok=1|0&code=…). */
export function ActionResult({ ok, code }: { ok?: string; code?: string }) {
  if (ok === "1")
    return (
      <p
        role="status"
        className="rounded-card border border-mint-200 bg-mint-100 px-4 py-3 text-navy"
      >
        C’est enregistré.
      </p>
    );
  if (ok === "0")
    return (
      <p
        role="alert"
        className="rounded-card border border-danger bg-danger-50 px-4 py-3 text-navy"
      >
        {(code && MESSAGES[code]) ?? "L’action n’a pas abouti. Réessaie."}
      </p>
    );
  return null;
}
