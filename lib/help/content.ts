/**
 * Texts of the public help pages (M11): /aide, /arnaques, /a-propos. Edit here, not
 * in the pages. Nothing invented: no figure, no partner, no team member.
 */

export type HelpEntry = { q: string; a: string };
export type HelpTheme = { id: string; title: string; entries: HelpEntry[] };

export const HELP_THEMES: HelpTheme[] = [
  {
    id: "compte",
    title: "Mon compte",
    entries: [
      {
        q: "Comment je crée mon compte ?",
        a: "Touche « Commencer gratuitement », indique ton nom et ton adresse e-mail, puis ouvre le lien reçu par e-mail. Pas de mot de passe à retenir.",
      },
      {
        q: "Je n’ai pas reçu le lien de connexion.",
        a: "Regarde dans les courriers indésirables (spams). Le lien peut mettre une minute à arriver. Tu peux en demander un nouveau après 60 secondes. Ouvre-le sur le téléphone où tu as fait la demande.",
      },
      {
        q: "Comment je supprime mon compte ?",
        a: "Dans Profil, touche « Supprimer mon compte ». Ton CV, tes candidatures et toutes tes données sont effacés.",
      },
      {
        q: "Comment je récupère mes données ?",
        a: "Dans Profil › Confidentialité, touche « Télécharger mes données » : tu reçois un fichier avec tout ce que JobRadar garde sur toi.",
      },
    ],
  },
  {
    id: "cv",
    title: "Mon CV",
    entries: [
      {
        q: "Quels fichiers je peux déposer ?",
        a: "Un PDF, un document Word ou une photo nette de ton CV, jusqu’à 5 Mo.",
      },
      {
        q: "Radar peut-il inventer des choses sur mon CV ?",
        a: "Non. Radar reformule uniquement ce que tu lui as donné ou confirmé. Chaque changement t’est montré avant de créer le PDF, et tu peux le refuser.",
      },
      {
        q: "Comment le score du CV est-il calculé ?",
        a: "Le score sur 100 regarde des critères précis : résultats chiffrés, profil en tête, longueur, dates cohérentes, compétences clés, lisibilité par les logiciels des recruteurs.",
      },
      {
        q: "Je peux modifier mon CV après ?",
        a: "Oui, dans Profil › Mon CV : tu changes le texte, le modèle et l’ordre des sections, puis tu télécharges un nouveau PDF.",
      },
    ],
  },
  {
    id: "offres",
    title: "Les offres",
    entries: [
      {
        q: "D’où viennent les offres ?",
        a: "D’entreprises vérifiées qui publient sur JobRadar et de sources d’offres de Côte d’Ivoire. Tu peux aussi coller une offre vue ailleurs pour que Radar l’analyse.",
      },
      {
        q: "Que veut dire le score sur 100 ?",
        a: "Il mesure à quel point l’offre correspond à ton profil : métier, ville, type de contrat, expérience et fraîcheur de l’offre. Les raisons sont expliquées sur chaque offre.",
      },
      {
        q: "JobRadar postule-t-il à ma place ?",
        a: "Non. Radar prépare ton CV adapté, ta lettre ou ton message, mais c’est toi qui envoies ta candidature.",
      },
    ],
  },
  {
    id: "paiement",
    title: "Paiement et pass",
    entries: [
      {
        q: "JobRadar est-il gratuit ?",
        a: "Oui : compte, CV refait et offres recommandées sont gratuits. Les pass ajoutent plus de lettres, d’offres et de messages à Radar pour une durée limitée.",
      },
      {
        q: "Comment je paie un pass ?",
        a: "Par Mobile Money : Wave, Orange Money, MTN MoMo ou Moov Money. Tu paies une fois ; le pass s’arrête tout seul à la fin, sans prélèvement automatique.",
      },
      {
        q: "J’ai payé mais mon pass n’est pas actif.",
        a: "La confirmation de l’opérateur peut prendre quelques minutes. Si rien n’a changé après 30 minutes, écris-nous depuis la page Contact avec la référence de ton paiement.",
      },
    ],
  },
  {
    id: "securite",
    title: "Sécurité et arnaques",
    entries: [
      {
        q: "Comment je reconnais une fausse offre ?",
        a: "Une offre qui te demande de l’argent, promet un salaire trop beau ou ne donne qu’un numéro personnel est suspecte. Lis le guide « Reconnaître une arnaque ».",
      },
      {
        q: "Mes données sont-elles protégées ?",
        a: "Ton CV est rangé dans un espace privé, accessible seulement avec ton compte. Personne ne voit tes informations sans ton accord.",
      },
    ],
  },
];

export const SCAM_GUIDE = {
  title: "Reconnaître une fausse offre d’emploi",
  intro:
    "Les fausses offres sont nombreuses, surtout sur WhatsApp et Facebook. Voici les signaux que Radar surveille, et ce que tu peux vérifier toi-même.",
  signs: [
    {
      title: "On te demande de l’argent",
      text: "Frais de dossier, de formation, de visite médicale ou de « réservation du poste » : un vrai employeur ne fait jamais payer un candidat.",
    },
    {
      title: "Le salaire est trop beau",
      text: "Un salaire très au-dessus du marché pour peu d’expérience, ou un poste à l’étranger « garanti » sans entretien, doit t’alerter.",
    },
    {
      title: "Seulement un numéro personnel",
      text: "Pas d’adresse, pas de site, pas d’adresse e-mail d’entreprise : seulement un numéro WhatsApp. Méfie-toi.",
    },
    {
      title: "Entreprise introuvable",
      text: "Cherche le nom de l’entreprise : si tu ne trouves ni locaux, ni site, ni registre de commerce, c’est un signal fort.",
    },
    {
      title: "Pression pour aller vite",
      text: "« Réponds aujourd’hui ou la place est perdue » : la pression sert à t’empêcher de vérifier.",
    },
    {
      title: "Documents demandés trop tôt",
      text: "Copie de ta pièce d’identité ou de ta carte bancaire avant tout entretien : ne l’envoie pas.",
    },
  ],
  actionsTitle: "Que faire si tu as un doute ?",
  actions: [
    "Ne paie rien et n’envoie aucun code reçu par SMS.",
    "Colle l’offre dans JobRadar : Radar l’analyse et te signale les risques.",
    "Écris-nous depuis la page Contact, sujet « Signaler une arnaque ».",
    "En cas d’escroquerie, rapproche-toi de la PLCC (Plateforme de lutte contre la cybercriminalité).",
  ],
} as const;

export const ABOUT = {
  title: "À propos de JobRadar",
  paragraphs: [
    "JobRadar aide les chercheurs d’emploi de Côte d’Ivoire à décrocher un travail plus vite, avec un coach dans leur téléphone : Radar.",
    "Radar lit ton CV, te pose quelques questions, le refait en PDF sans rien inventer, te propose chaque jour les offres qui te correspondent et prépare tes candidatures. C’est toi qui décides et qui postules.",
    "L’application est pensée pour les téléphones Android et la data mobile : elle est légère, s’installe depuis le navigateur sans passer par un store, et garde l’essentiel consultable hors ligne.",
  ],
  valuesTitle: "Nos engagements",
  values: [
    "Rien d’inventé : ni sur ton CV, ni sur nos pages.",
    "Tes données restent à toi : tu peux les télécharger ou tout supprimer à tout moment.",
    "Des offres vérifiées : les signaux d’arnaque sont repérés et signalés.",
    "Un prix juste : l’essentiel est gratuit, les pass se paient en Mobile Money, sans abonnement caché.",
  ],
} as const;

export const CONTACT_TOPICS = [
  { value: "compte", label: "Mon compte" },
  { value: "cv", label: "Mon CV" },
  { value: "offres", label: "Une offre" },
  { value: "paiement", label: "Un paiement" },
  { value: "arnaque", label: "Signaler une arnaque" },
  { value: "recruteur", label: "Je recrute" },
  { value: "autre", label: "Autre chose" },
] as const;
