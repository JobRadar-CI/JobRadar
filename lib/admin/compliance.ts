/**
 * Register of processing activities and transfers outside Côte d'Ivoire (CLAUDE.md §15,
 * law n° 2013-450, ARTCI). Kept in code next to the features it describes; the
 * compliance page shows it with the live figures. Update it with every new processing.
 */
export type Processing = {
  purpose: string;
  data: string;
  basis: string;
  retention: string;
};

export const PROCESSING: Processing[] = [
  {
    purpose: "Compte et connexion",
    data: "Nom, e-mail ou téléphone, ville",
    basis: "Contrat (utilisation du service)",
    retention: "Tant que le compte existe",
  },
  {
    purpose: "Analyse et amélioration du CV par l’IA",
    data: "CV déposé, profil, réponses aux questions",
    basis: "Consentement (horodaté à l’inscription)",
    retention: "Tant que le compte existe",
  },
  {
    purpose: "Recommandation d’offres et candidatures",
    data: "Profil, préférences, candidatures, notes",
    basis: "Contrat",
    retention: "Tant que le compte existe",
  },
  {
    purpose: "Visibilité auprès des recruteurs",
    data: "Profil choisi par la personne",
    basis: "Consentement (réglage dans le profil)",
    retention: "Jusqu’au retrait du consentement",
  },
  {
    purpose: "Notifications et e-mails",
    data: "Abonnement push du navigateur, e-mail",
    basis: "Consentement (activé par la personne)",
    retention: "Jusqu’à la désactivation",
  },
  {
    purpose: "Paiement Mobile Money",
    data: "Formule, montant, opérateur, référence",
    basis: "Contrat et obligations comptables",
    retention: "Durée légale comptable",
  },
  {
    purpose: "Sécurité et prévention des abus",
    data: "Journal d’actions sans contenu personnel",
    basis: "Intérêt légitime",
    retention: "Ligne anonyme après suppression du compte",
  },
];

export type Transfer = {
  provider: string;
  role: string;
  location: string;
  /** Environment variable whose presence means the service is switched on. */
  env: string | null;
};

export const TRANSFERS: Transfer[] = [
  {
    provider: "Vercel",
    role: "Hébergement du site",
    location: "Union européenne et États-Unis",
    env: null,
  },
  {
    provider: "Supabase",
    role: "Base de données, fichiers, connexion",
    location: "Union européenne",
    env: null,
  },
  {
    provider: "Anthropic",
    role: "IA de Radar (CV, lettres, conversation)",
    location: "États-Unis",
    env: "ANTHROPIC_API_KEY",
  },
  {
    provider: "Resend",
    role: "E-mails de connexion et d’alerte",
    location: "États-Unis",
    env: "RESEND_API_KEY",
  },
  {
    provider: "Google, Mozilla, Apple",
    role: "Acheminement des notifications",
    location: "Selon le téléphone",
    env: "VAPID_PRIVATE_KEY",
  },
  {
    provider: "Agrégateur Mobile Money",
    role: "Paiement des pass",
    location: "À confirmer avec le prestataire",
    env: "CINETPAY_API_KEY",
  },
  {
    provider: "Techmap",
    role: "Collecte d’offres d’emploi (aucune donnée de candidat)",
    location: "À confirmer avec le prestataire",
    env: "TECHMAP_API_KEY",
  },
];

/** Whether a service is switched on: presence of its key only, never its value. */
export function isActive(
  t: Transfer,
  env: Record<string, string | undefined> = process.env,
): boolean {
  return t.env === null || Boolean(env[t.env]?.trim());
}
