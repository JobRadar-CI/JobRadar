import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/features/legal/LegalPage";
import { LEGAL, PENDING } from "@/lib/legal";

export const metadata: Metadata = { title: "Conditions d’utilisation" };

/** Terms of use in plain French. To be reviewed by the product owner before launch. */
export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Conditions d’utilisation"
      title="Les règles du jeu"
      updatedAt={LEGAL.updatedAt}
    >
      <p>
        En créant un compte sur JobRadar, tu acceptes ces conditions. Elles sont
        écrites simplement ; si quelque chose n’est pas clair, écris-nous (
        {LEGAL.contactEmail ?? PENDING}).
      </p>

      <h2>Le service</h2>
      <p>
        JobRadar t’aide à améliorer ton CV, à trouver des offres d’emploi en
        Côte d’Ivoire et à préparer tes candidatures, avec l’aide de Radar, un
        assistant d’intelligence artificielle. Éditeur :{" "}
        {LEGAL.publisher ?? PENDING}.
      </p>

      <h2>Ce que fait Radar, et ce qu’il ne fait pas</h2>
      <ul>
        <li>
          Radar te propose des textes et des conseils : relis-les toujours avant
          de les utiliser.
        </li>
        <li>
          Radar n’invente rien : il travaille uniquement avec ce que tu lui as
          donné.
        </li>
        <li>
          Radar ne postule jamais et n’envoie aucun message à ta place : c’est
          toujours toi qui envoies.
        </li>
        <li>JobRadar ne garantit pas d’obtenir un entretien ou un emploi.</li>
      </ul>

      <h2>Les offres d’emploi</h2>
      <p>
        Les offres viennent de sources extérieures ou de notre équipe. Nous
        signalons celles qui semblent suspectes, sans pouvoir tout vérifier.{" "}
        <strong>Un vrai recruteur ne demande jamais d’argent</strong> : ne paie
        jamais de « frais de dossier », de formation ou de tenue pour obtenir un
        poste.
      </p>

      <h2>Gratuit et pass</h2>
      <ul>
        <li>
          JobRadar est gratuit, avec des limites indiquées sur la page des
          offres payantes.
        </li>
        <li>
          Les pass se paient par Mobile Money, pour une durée fixe. Il n’y a{" "}
          <strong>aucun prélèvement automatique</strong> : rien n’est renouvelé
          sans ton action.
        </li>
        <li>Un pass pris avant la fin du précédent s’ajoute à la suite.</li>
      </ul>

      <h2>Ton compte</h2>
      <ul>
        <li>
          Donne des informations exactes et garde l’accès à ton téléphone ou ton
          e-mail.
        </li>
        <li>
          Interdit : utiliser le compte de quelqu’un d’autre, publier un contenu
          illégal ou trompeur, copier le catalogue d’offres de façon
          automatique, ou détourner le service.
        </li>
        <li>
          En cas d’abus, nous pouvons limiter ou suspendre un compte, après
          t’avoir prévenu quand c’est possible.
        </li>
        <li>Tu peux supprimer ton compte à tout moment depuis ton profil.</li>
      </ul>

      <h2>Tes données</h2>
      <p>
        Tout est expliqué dans la{" "}
        <Link href="/confidentialite" className="underline">
          politique de confidentialité
        </Link>
        .
      </p>

      <h2>Changements</h2>
      <p>
        Si ces conditions changent, nous te prévenons dans l’application avant
        qu’elles s’appliquent. Elles sont régies par le droit ivoirien.
      </p>
    </LegalPage>
  );
}
