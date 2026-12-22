import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/features/legal/LegalPage";
import { LEGAL, PENDING } from "@/lib/legal";

export const metadata: Metadata = { title: "Confidentialité" };

/** Privacy policy in plain French (CLAUDE.md §15, law n° 2013-450). */
export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Confidentialité"
      title="Tes données, en clair"
      updatedAt={LEGAL.updatedAt}
    >
      <p>
        JobRadar t’aide à trouver un emploi : améliorer ton CV, te proposer des
        offres et préparer tes candidatures. Pour ça, nous utilisons certaines
        de tes données. Voici lesquelles, pourquoi, et comment tu gardes la
        main.
      </p>

      <h2>Qui est responsable ?</h2>
      <p>
        L’éditeur de JobRadar : {LEGAL.publisher ?? PENDING}
        {LEGAL.address ? `, ${LEGAL.address}` : ""}. Contact :{" "}
        {LEGAL.contactEmail ?? PENDING}. Déclaration à l’ARTCI (loi n° 2013-450
        relative à la protection des données à caractère personnel) :{" "}
        {LEGAL.artciDeclaration ?? PENDING}.
      </p>

      <h2>Les données utilisées</h2>
      <ul>
        <li>Ton compte : nom, numéro de téléphone ou e-mail, ville.</li>
        <li>Ton CV, tes réponses aux questions de Radar et ton CV amélioré.</li>
        <li>
          Tes candidatures : offres choisies, lettres et messages préparés,
          statut, rappels.
        </li>
        <li>Tes échanges avec Radar.</li>
        <li>
          Tes paiements : formule, montant, opérateur et référence. Nous ne
          voyons jamais ton code Mobile Money.
        </li>
        <li>
          Si tu actives les notifications : un identifiant technique de ton
          téléphone, rien d’autre.
        </li>
      </ul>

      <h2>Pourquoi</h2>
      <ul>
        <li>
          Faire fonctionner le service que tu demandes (CV, offres,
          candidatures, suivi).
        </li>
        <li>
          Analyser ton CV avec l’intelligence artificielle, uniquement si tu
          l’as accepté avant le dépôt. Radar n’invente rien et ne postule jamais
          à ta place.
        </li>
        <li>
          Te prévenir des offres et des relances, uniquement si tu l’as activé.
        </li>
        <li>
          Prévenir les abus et les arnaques, et assurer la sécurité du service.
        </li>
      </ul>
      <p>
        Tes données ne sont jamais vendues ni utilisées pour de la publicité.
      </p>

      <h2>Qui y a accès</h2>
      <p>
        Seulement toi, et l’équipe JobRadar quand c’est nécessaire pour t’aider
        (sans accès au contenu de ton CV dans son outil d’administration). Nos
        prestataires techniques traitent les données pour notre compte, en
        dehors de la Côte d’Ivoire :
      </p>
      <ul>
        <li>Vercel (hébergement du site, Europe et États-Unis) ;</li>
        <li>Supabase (base de données et fichiers, Union européenne) ;</li>
        <li>
          Anthropic (intelligence artificielle de Radar, États-Unis), dès son
          activation ;
        </li>
        <li>
          Google, Mozilla ou Apple, selon ton téléphone, pour acheminer les
          notifications ;
        </li>
        <li>
          MoneyFusion (paiement Mobile Money), qui reçoit ton nom, ton numéro
          Mobile Money et le montant, dès l’ouverture des paiements ;
        </li>
        <li>
          Resend (envoi des e-mails) et, dès la connexion par téléphone, le
          fournisseur de SMS ou de WhatsApp.
        </li>
      </ul>

      <h2>Combien de temps</h2>
      <p>
        Tant que ton compte existe. Si tu le supprimes, ton profil, tes CV, tes
        candidatures, tes messages et tes paiements sont effacés tout de suite.
        Il ne reste qu’une ligne anonyme « compte supprimé » dans notre journal
        de sécurité.
      </p>

      <h2>Sécurité</h2>
      <p>
        Connexion chiffrée, chaque personne ne voit que ses propres données,
        fichiers privés accessibles par des liens valables 10 minutes, accès
        d’administration limité et journalisé.
      </p>

      <h2>Tes droits</h2>
      <ul>
        <li>
          Voir et télécharger tes données : Profil ›{" "}
          <strong>Télécharger mes données</strong>.
        </li>
        <li>Les corriger : depuis ton profil et l’écran de ton CV.</li>
        <li>
          Tout supprimer : Profil › <strong>Supprimer mon compte</strong>, en un
          clic.
        </li>
        <li>
          Retirer ton accord pour les notifications : Profil › Notifications.
        </li>
        <li>
          Pour toute question, écris-nous ({LEGAL.contactEmail ?? PENDING}). Tu
          peux aussi saisir l’ARTCI.
        </li>
      </ul>

      <h2>Cookies</h2>
      <p>
        Seulement ceux qui te gardent connecté. Pas de cookie publicitaire, pas
        de pisteur. Sur ton téléphone, JobRadar garde une copie de tes offres
        gardées et de ton CV pour le mode hors ligne ; elle est effacée quand tu
        te déconnectes.
      </p>

      <p className="text-sm text-muted">
        Voir aussi les{" "}
        <Link href="/cgu" className="underline">
          conditions d’utilisation
        </Link>
        .
      </p>
    </LegalPage>
  );
}
