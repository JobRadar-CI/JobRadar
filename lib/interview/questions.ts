/**
 * Chantier 5 · Interview questions written by hand, by sector, for the Ivorian job
 * market. Each question comes with what the recruiter wants to know and a tip.
 * No AI is involved in this content.
 */

export type InterviewQuestion = {
  id: string;
  question: string;
  /** What the recruiter is checking. */
  why: string;
  /** How to build a good answer. */
  tip: string;
};

export type InterviewSector = {
  slug: string;
  label: string;
  questions: InterviewQuestion[];
};

const q = (
  id: string,
  question: string,
  why: string,
  tip: string,
): InterviewQuestion => ({
  id,
  // French typography: no line break before "?" or ":".
  question: question.replace(/ ([?:!])/g, "\u00a0$1"),
  why,
  tip,
});

export const COMMON_QUESTIONS: InterviewQuestion[] = [
  q(
    "presente-toi",
    "Présente-toi en une minute.",
    "Ta capacité à résumer ton parcours et à le relier au poste.",
    "Trois temps : qui tu es aujourd’hui, une ou deux réussites, puis pourquoi ce poste. Évite de raconter ta vie depuis l’école.",
  ),
  q(
    "pourquoi-nous",
    "Pourquoi veux-tu travailler chez nous ?",
    "Si tu t’es renseigné sur l’entreprise, ou si tu postules partout.",
    "Cite un fait précis sur l’entreprise (un produit, une agence, un projet), puis relie-le à ce que tu sais faire.",
  ),
  q(
    "difficulte",
    "Raconte une difficulté au travail et comment tu l’as résolue.",
    "Ta façon de réagir sous pression et ton honnêteté.",
    "Méthode simple : la situation, ce que TU as fait, le résultat. Termine par ce que tu en as appris.",
  ),
  q(
    "defaut",
    "Quel est ton principal défaut ?",
    "Ta lucidité sur toi-même.",
    "Choisis un vrai défaut qui ne bloque pas le poste, et montre ce que tu fais pour le corriger.",
  ),
  q(
    "salaire",
    "Quelles sont tes prétentions salariales ?",
    "Si tu connais le marché et ta valeur.",
    "Donne une fourchette réaliste pour ce métier à Abidjan ou dans ta ville, puis dis que tu restes ouvert à la discussion.",
  ),
  q(
    "questions",
    "As-tu des questions pour nous ?",
    "Ton intérêt réel pour le poste.",
    "Prépare toujours 2 questions : les missions des premiers mois, l’équipe, la suite du recrutement. Évite de commencer par les congés.",
  ),
];

export const SECTORS: InterviewSector[] = [
  {
    slug: "commerce",
    label: "Commerce et vente",
    questions: [
      q(
        "commerce-client-difficile",
        "Un client trouve ton prix trop cher. Que lui réponds-tu ?",
        "Ta capacité à défendre la valeur sans brader.",
        "Ne baisse pas le prix tout de suite. Reformule son besoin, rappelle ce que le produit lui apporte, puis propose une option adaptée.",
      ),
      q(
        "commerce-vente-fier",
        "Raconte une vente dont tu es fier ou fière.",
        "Des résultats concrets.",
        "Donne un chiffre : montant, nombre de clients, pourcentage de l’objectif atteint. Explique ce que tu as fait de différent.",
      ),
      q(
        "commerce-prospection",
        "Comment trouves-tu de nouveaux clients ?",
        "Ton autonomie et ta méthode.",
        "Cite tes outils réels : terrain, appels, WhatsApp Business, recommandations. Dis combien de contacts tu fais par semaine.",
      ),
      q(
        "commerce-objectif",
        "Que fais-tu si tu n’atteins pas ton objectif du mois ?",
        "Ta réaction face à l’échec.",
        "Montre que tu analyses (quels clients, quels produits) et que tu proposes un plan, sans accuser le marché.",
      ),
      q(
        "commerce-recouvrement",
        "Un bon client paie toujours en retard. Comment fais-tu ?",
        "Ton sens des affaires au-delà de la vente.",
        "Parle de relance polie mais ferme, d’échéancier écrit, et d’alerte à ton responsable si le retard dure.",
      ),
    ],
  },
  {
    slug: "comptabilite",
    label: "Comptabilité et finance",
    questions: [
      q(
        "compta-cloture",
        "Comment prépares-tu une clôture mensuelle ?",
        "Ta rigueur et ta méthode.",
        "Liste tes étapes dans l’ordre : rapprochements, factures non parvenues, provisions, contrôles, états. Cite le logiciel utilisé (Sage, Excel…).",
      ),
      q(
        "compta-ecart",
        "Tu trouves un écart en rapprochement bancaire. Que fais-tu ?",
        "Ta capacité à chercher l’origine d’une erreur.",
        "Explique ta démarche : vérifier les dates, les montants inversés, les frais bancaires, puis documenter et corriger.",
      ),
      q(
        "compta-syscohada",
        "Que connais-tu du SYSCOHADA ?",
        "Ta maîtrise du référentiel utilisé en Côte d’Ivoire.",
        "Dis honnêtement ce que tu as pratiqué : plan de comptes, états financiers, liasse. Donne un exemple de travail réel.",
      ),
      q(
        "compta-fiscal",
        "Quelles déclarations fiscales as-tu déjà préparées ?",
        "Ton expérience pratique.",
        "Cite seulement celles que tu as vraiment faites (TVA, ITS, acomptes…) et à quelle fréquence.",
      ),
      q(
        "compta-pression",
        "Ton responsable te demande d’enregistrer une dépense sans justificatif. Que fais-tu ?",
        "Ton éthique.",
        "Reste poli et ferme : tu demandes le justificatif, et tu expliques le risque en cas de contrôle.",
      ),
    ],
  },
  {
    slug: "batiment",
    label: "Bâtiment et travaux publics",
    questions: [
      q(
        "btp-securite",
        "Comment fais-tu respecter la sécurité sur un chantier ?",
        "Ta priorité donnée à la vie des équipes.",
        "Parle des EPI, du briefing du matin, et d’un exemple où tu as arrêté un travail dangereux.",
      ),
      q(
        "btp-retard",
        "Le chantier prend du retard à cause d’une livraison. Que fais-tu ?",
        "Ton organisation et ta réactivité.",
        "Réorganise les tâches qui ne dépendent pas de la livraison, préviens ton responsable, cherche une autre source.",
      ),
      q(
        "btp-plans",
        "Sais-tu lire un plan ? Donne un exemple.",
        "Ta compétence technique de base.",
        "Cite un ouvrage réel : type de bâtiment, ce que tu as implanté ou contrôlé à partir du plan.",
      ),
      q(
        "btp-equipe",
        "Comment gères-tu une équipe d’ouvriers ?",
        "Ton leadership.",
        "Donne la taille de l’équipe, comment tu répartis le travail et comment tu règles un conflit.",
      ),
      q(
        "btp-qualite",
        "Comment contrôles-tu la qualité d’un ouvrage ?",
        "Ta rigueur.",
        "Cite des contrôles concrets : dosage du béton, aplomb, niveau, réception avec le client.",
      ),
    ],
  },
  {
    slug: "informatique",
    label: "Informatique et numérique",
    questions: [
      q(
        "info-projet",
        "Décris un projet technique dont tu es fier ou fière.",
        "Ton niveau réel et ton rôle exact.",
        "Dis ce que TU as fait, les technologies, et le résultat (utilisateurs, temps gagné). Un lien GitHub ou une démo aide.",
      ),
      q(
        "info-panne",
        "Comment cherches-tu la cause d’une panne ?",
        "Ta méthode de diagnostic.",
        "Décris tes étapes : reproduire, lire les journaux, isoler, corriger, puis éviter que ça revienne.",
      ),
      q(
        "info-vulgariser",
        "Explique un sujet technique à une personne non technique.",
        "Ta communication avec les clients et les collègues.",
        "Prends un exemple simple de la vie courante et évite le jargon.",
      ),
      q(
        "info-apprendre",
        "Comment apprends-tu une nouvelle technologie ?",
        "Ton autonomie.",
        "Cite une technologie apprise récemment, en combien de temps, et ce que tu as construit avec.",
      ),
      q(
        "info-delai",
        "On te demande une fonctionnalité impossible à finir dans le délai. Que fais-tu ?",
        "Ton honnêteté et ton sens des priorités.",
        "Propose une première version plus simple dans le délai, et explique ce qui viendra ensuite.",
      ),
    ],
  },
  {
    slug: "banque",
    label: "Banque, assurance et microfinance",
    questions: [
      q(
        "banque-conformite",
        "Un client veut déposer une grosse somme en espèces sans justificatif. Que fais-tu ?",
        "Ta connaissance des règles anti-blanchiment.",
        "Tu appliques la procédure : demande de justificatif, et signalement au service conformité si besoin, sans accuser le client.",
      ),
      q(
        "banque-vente",
        "Comment proposes-tu un produit (crédit, épargne) à un client ?",
        "Ton sens commercial et ton conseil.",
        "Pars toujours du besoin du client, puis présente le produit qui y répond. Cite tes résultats si tu en as.",
      ),
      q(
        "banque-mecontent",
        "Un client en colère crie au guichet. Comment réagis-tu ?",
        "Ton calme et ton sens du service.",
        "Écoute sans couper, reformule, propose une solution ou un délai précis, puis fais le suivi.",
      ),
      q(
        "banque-credit",
        "Sur quoi te bases-tu pour accorder un microcrédit ?",
        "Ton analyse du risque.",
        "Parle de capacité de remboursement, d’historique, de garanties et de visite de l’activité.",
      ),
      q(
        "banque-confidentialite",
        "Un proche te demande le solde du compte d’un client. Que fais-tu ?",
        "Le secret bancaire.",
        "Tu refuses poliment, sans exception : c’est la règle.",
      ),
    ],
  },
  {
    slug: "logistique",
    label: "Logistique et transport",
    questions: [
      q(
        "logi-stock",
        "Comment évites-tu les écarts de stock ?",
        "Ta rigueur.",
        "Parle d’inventaires tournants, d’entrées et sorties enregistrées tout de suite, et cite l’outil utilisé.",
      ),
      q(
        "logi-retard",
        "Un camion n’arrive pas et un client attend sa livraison. Que fais-tu ?",
        "Ta réactivité.",
        "Préviens le client avec un nouveau délai réaliste, cherche une solution de remplacement, informe ton responsable.",
      ),
      q(
        "logi-priorites",
        "Tu as trois commandes urgentes en même temps. Comment choisis-tu ?",
        "Ton sens des priorités.",
        "Explique tes critères : date promise, importance du client, faisabilité, et que tu préviens ceux qui attendent.",
      ),
      q(
        "logi-securite",
        "Quelles règles de sécurité appliques-tu dans un entrepôt ?",
        "Ta prudence.",
        "Cite des règles concrètes : chargement, circulation des engins, port des EPI, rangement.",
      ),
      q(
        "logi-chiffre",
        "Donne un résultat chiffré que tu as obtenu.",
        "Ton impact réel.",
        "Exemple : délai de préparation réduit, erreurs de livraison en baisse. Donne le chiffre avant et après.",
      ),
    ],
  },
  {
    slug: "sante",
    label: "Santé",
    questions: [
      q(
        "sante-urgences",
        "Comment gères-tu plusieurs patients urgents en même temps ?",
        "Ton sens du tri et ton calme.",
        "Explique comment tu évalues la gravité, qui tu appelles en renfort, et comment tu restes calme.",
      ),
      q(
        "sante-refus",
        "Un patient refuse un soin. Que fais-tu ?",
        "Ton respect du patient.",
        "Écoute ses raisons, explique simplement, informe le médecin, et note le refus dans le dossier.",
      ),
      q(
        "sante-transmission",
        "Comment assures-tu la transmission avec l’équipe suivante ?",
        "Ta rigueur.",
        "Parle des transmissions écrites et orales, des points critiques, et de la vérification des traitements.",
      ),
      q(
        "sante-erreur",
        "Tu remarques une erreur de dosage d’un collègue. Que fais-tu ?",
        "Ton honnêteté et la sécurité du patient.",
        "La sécurité du patient d’abord : tu interviens tout de suite, puis tu en parles au responsable, sans humilier.",
      ),
      q(
        "sante-hygiene",
        "Quelles règles d’hygiène appliques-tu chaque jour ?",
        "Tes bons réflexes.",
        "Cite des gestes concrets : lavage des mains, tri des déchets, matériel stérile.",
      ),
    ],
  },
  {
    slug: "hotellerie",
    label: "Hôtellerie et restauration",
    questions: [
      q(
        "hotel-client",
        "Un client se plaint de son plat ou de sa chambre. Que fais-tu ?",
        "Ton sens du service.",
        "Excuse-toi sans te justifier, propose une solution immédiate, et préviens ton responsable.",
      ),
      q(
        "hotel-rush",
        "Comment t’organises-tu pendant le coup de feu ?",
        "Ton efficacité sous pression.",
        "Parle de mise en place avant le service, de communication avec la cuisine ou la réception, et de calme.",
      ),
      q(
        "hotel-hygiene",
        "Quelles règles d’hygiène respectes-tu ?",
        "La sécurité des clients.",
        "Cite des règles précises : chaîne du froid, dates, propreté du poste, tenue.",
      ),
      q(
        "hotel-horaires",
        "Es-tu disponible le soir et le week-end ?",
        "Ta disponibilité réelle.",
        "Réponds honnêtement. Si tu as une contrainte, dis-la tout de suite avec une solution.",
      ),
      q(
        "hotel-langues",
        "Parles-tu anglais avec les clients ?",
        "Ton niveau pour accueillir des étrangers.",
        "Donne ton vrai niveau et un exemple. Si c’est faible, dis ce que tu fais pour progresser.",
      ),
    ],
  },
  {
    slug: "administration",
    label: "Administration et secrétariat",
    questions: [
      q(
        "admin-priorites",
        "Ton responsable te donne trois urgences en même temps. Que fais-tu ?",
        "Ton organisation.",
        "Demande l’ordre de priorité si ce n’est pas clair, puis informe des délais.",
      ),
      q(
        "admin-outils",
        "Quels outils bureautiques maîtrises-tu ?",
        "Ton niveau pratique.",
        "Cite les outils et ce que tu fais avec : tableaux Excel, courriers Word, agenda partagé. Reste honnête sur ton niveau.",
      ),
      q(
        "admin-confidentiel",
        "Comment protèges-tu les documents confidentiels ?",
        "Ta discrétion.",
        "Parle de rangement, de mots de passe, et de ne jamais partager sans autorisation.",
      ),
      q(
        "admin-accueil",
        "Un visiteur arrive sans rendez-vous et insiste. Que fais-tu ?",
        "Ton tact.",
        "Accueille-le poliment, prends ses coordonnées et l’objet, propose un rendez-vous.",
      ),
      q(
        "admin-classement",
        "Comment organises-tu le classement des dossiers ?",
        "Ta rigueur.",
        "Décris une méthode simple : par client ou par date, papier et numérique, et qui peut y accéder.",
      ),
    ],
  },
];

export const GENERAL_SLUG = "general";

export function sectorBySlug(slug: string | undefined): InterviewSector | null {
  return SECTORS.find((s) => s.slug === slug) ?? null;
}

export function findQuestion(id: string): InterviewQuestion | null {
  for (const question of [
    ...COMMON_QUESTIONS,
    ...SECTORS.flatMap((s) => s.questions),
  ])
    if (question.id === id) return question;
  return null;
}

// Order matters: the most specific sectors first ("chargé de clientèle banque").
const KEYWORDS: Array<[string, RegExp]> = [
  ["banque", /banq|assuran|credit|microfinance|guichet/],
  ["sante", /sant|infirm|medec|pharma|sage-femme|aide-soign|laborant/],
  ["hotellerie", /hotel|restaura|cuisin|serveu|reception|barman/],
  ["logistique", /logist|magasin|stock|transport|chauffeur|entrepot|livr/],
  [
    "informatique",
    /informat|develop|web|reseau|data|logiciel|numerique|\bit\b/,
  ],
  [
    "batiment",
    /btp|batiment|chantier|macon|genie civil|conducteur de travaux|electric|plomb/,
  ],
  ["comptabilite", /compta|financ|audit|fiscal|tresor/],
  [
    "administration",
    /secretar|assistant|administra|accueil|\brh\b|ressources humaines/,
  ],
  ["commerce", /commerc|vend|vente|caiss|marketing|client/],
];

/** A sector guessed from a job title or category; null when nothing matches. */
export function guessSector(text: string | null | undefined): string | null {
  if (!text) return null;
  const t = text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return KEYWORDS.find(([, re]) => re.test(t))?.[0] ?? null;
}
