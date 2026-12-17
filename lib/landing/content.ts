/**
 * All texts of the public home page (docs/LANDING_PAGE.md). Edit here, not in the
 * components. Nothing fictional is presented as real: the CV before/after and the
 * testimonials are labelled as examples, and no user count or company logo is shown.
 * Prices come from the `plans` table, not from this file.
 */

export const SLOGAN = "Détectez votre avenir.";

export const NAV_LINKS = [
  { href: "/#comment-ca-marche", label: "Comment ça marche" },
  { href: "/#tarifs", label: "Tarifs" },
  { href: "/#recruteurs", label: "Recruteurs" },
  { href: "/aide", label: "Aide" },
] as const;

export const HERO = {
  titleStart: "Fini la recherche d’emploi en solo.",
  titleBrand: "Radar",
  titleEnd: "t’accompagne.",
  text: "Ton CV refait en PDF, les offres de Côte d’Ivoire qui te correspondent chaque jour et des candidatures prêtes en quelques minutes.",
  cta: "Commencer gratuitement",
  ctaSignedIn: "Ouvrir mon espace",
  reassurance: "Gratuit · sans carte · fonctionne sur tous les Android",
} as const;

export const TRUST = [
  { icon: "map", title: "Pensé pour la Côte d’Ivoire" },
  { icon: "signal", title: "Léger, même en 3G" },
  { icon: "shield", title: "Offres vérifiées anti-arnaque" },
  {
    icon: "lock",
    title: "Tes données restent à toi",
    href: "/confidentialite",
  },
] as const;

export const STEPS = {
  title: "3 étapes vers ton prochain emploi",
  items: [
    {
      title: "Dépose ton CV",
      text: "PDF, Word ou simple photo. Radar le lit et te pose quelques questions.",
    },
    {
      title: "Radar le refait",
      text: "Un CV clair, en PDF, mis en valeur. Rien n’est inventé : tu valides chaque changement.",
    },
    {
      title: "Postule aux bonnes offres",
      text: "Chaque jour, les offres qui te correspondent, avec un score sur 100 expliqué.",
    },
  ],
} as const;

export const FEATURES = {
  title: "Un coach emploi dans ta poche",
  items: [
    {
      icon: "file",
      title: "CV refait en PDF",
      text: "Deux modèles lisibles par les recruteurs, prêts à envoyer.",
    },
    {
      icon: "target",
      title: "Offres avec score sur 100",
      text: "Tu sais tout de suite pourquoi une offre te correspond.",
    },
    {
      icon: "message",
      title: "Lettre et message WhatsApp",
      text: "Une lettre ou un message adapté à chaque offre, en un geste.",
    },
    {
      icon: "list",
      title: "Suivi des candidatures",
      text: "Où tu as postulé, quand relancer, ce qui avance.",
    },
    {
      icon: "mic",
      title: "Simulation d’entretien",
      text: "Entraîne-toi sur les questions probables du poste.",
    },
    {
      icon: "alert",
      title: "Alerte arnaque",
      text: "Frais demandés, promesses trop belles : Radar te prévient.",
    },
  ],
} as const;

export const BEFORE_AFTER = {
  title: "Ton CV, avant et après Radar",
  exampleLabel: "Exemple",
  intro: "Exemple fictif : le CV d’Aya, responsable logistique à Abidjan.",
  before: {
    label: "Avant",
    score: 58,
    lines: [
      "Responsable logistique, 2019 – 2024",
      "Gestion des stocks et des livraisons",
      "Travail en équipe",
    ],
  },
  after: {
    label: "Après",
    score: 86,
    lines: [
      { text: "Responsable logistique, 2019 – 2024", added: false },
      {
        text: "150 commandes préparées par jour sur 3 entrepôts",
        added: true,
      },
      { text: "Gestion des stocks et des livraisons", added: false },
      { text: "Encadrement d’une équipe de 6 magasiniers", added: true },
    ],
  },
  note: "Surligné : reformulé à partir des réponses d’Aya. Rien n’est ajouté sans toi.",
} as const;

export const PRICING = {
  title: "Gratuit pour commencer",
  text: "Paie seulement si tu veux aller plus vite. Pas de prélèvement automatique.",
  operators: ["Wave", "Orange Money", "MTN MoMo", "Moov Money"],
  free: "Commencer gratuitement",
  pass: "Choisir ce pass",
  highlight: "Le plus choisi",
  unavailable:
    "Les formules s’affichent ici dès qu’elles sont disponibles. L’inscription reste gratuite.",
} as const;

export const TESTIMONIALS = {
  title: "Ils ont trouvé avec Radar",
  exampleLabel: "Exemple",
  /** Shown outside production only, always labelled as examples (LANDING_PAGE §4.10). */
  examples: [
    {
      quote:
        "Mon CV était trop long. Radar l’a rendu clair et j’ai eu deux entretiens la même semaine.",
      initials: "K. A.",
      job: "Comptable",
      city: "Cocody",
    },
    {
      quote:
        "Le score m’aide à choisir les offres. Je ne perds plus mon temps.",
      initials: "M. T.",
      job: "Commercial terrain",
      city: "Yopougon",
    },
    {
      quote: "L’alerte arnaque m’a évité de payer des « frais de dossier ».",
      initials: "S. K.",
      job: "Assistante de direction",
      city: "Bouaké",
    },
  ],
} as const;

export const RECRUITERS = {
  title: "Recrutez les bons profils, déjà préparés.",
  text: "Offres vérifiées, candidats triés par score, suivi des entretiens.",
  cta: "Publier une offre",
} as const;

export const FAQ = {
  title: "Questions fréquentes",
  more: "Toutes les questions",
  items: [
    {
      q: "C’est vraiment gratuit ?",
      a: "Oui. Tu crées ton compte, refais ton CV et reçois des offres sans payer. Les pass ajoutent plus de lettres, plus d’offres et plus de messages à Radar, pour 7 jours ou un mois, sans prélèvement automatique.",
    },
    {
      q: "Radar peut-il inventer des choses sur mon CV ?",
      a: "Non. Radar reformule uniquement ce que tu lui as donné ou confirmé. Il te montre chaque changement avant de créer le PDF, et tu peux tout refuser.",
    },
    {
      q: "Comment je paie un pass ?",
      a: "Par Mobile Money : Wave, Orange Money, MTN MoMo ou Moov Money. Tu paies une fois, le pass s’arrête tout seul à la fin.",
    },
    {
      q: "D’où viennent les offres ?",
      a: "D’entreprises qui publient sur JobRadar et de sources d’offres de Côte d’Ivoire. Les offres suspectes sont signalées ou retirées.",
    },
    {
      q: "Mes données sont-elles protégées ?",
      a: "Ton CV est stocké dans un espace privé. Tu peux télécharger toutes tes données ou supprimer ton compte en un geste, depuis ton profil.",
    },
    {
      q: "Ça marche sans beaucoup de data ?",
      a: "Oui. L’appli est légère, fonctionne en 3G et garde tes offres sauvegardées et ton CV consultables hors ligne.",
    },
  ],
} as const;

export const FINAL_CTA = {
  title: "Ton prochain emploi commence ici",
  cta: "Commencer gratuitement",
  install: "Installer l’appli",
} as const;

export const FOOTER = {
  place: "Abidjan, Côte d’Ivoire",
  columns: [
    {
      title: "Produit",
      links: [
        { href: "/#comment-ca-marche", label: "Comment ça marche" },
        { href: "/#tarifs", label: "Tarifs" },
        { href: "/installer", label: "Installer l’appli" },
        { href: "/recruteurs", label: "Recruteurs" },
        { href: "/a-propos", label: "À propos" },
      ],
    },
    {
      title: "Aide",
      links: [
        { href: "/aide", label: "Questions fréquentes" },
        { href: "/arnaques", label: "Reconnaître une arnaque" },
        { href: "/contact", label: "Contact" },
      ],
    },
    {
      title: "Légal",
      links: [
        { href: "/confidentialite", label: "Confidentialité" },
        { href: "/cgu", label: "Conditions d’utilisation" },
        { href: "/mentions-legales", label: "Mentions légales" },
      ],
    },
  ],
} as const;

export const SEO = {
  title: "JobRadar · Ton coach emploi en Côte d’Ivoire",
  description:
    "Ton CV refait en PDF, les offres de Côte d’Ivoire qui te correspondent avec un score sur 100, et des candidatures prêtes en quelques minutes. Gratuit.",
} as const;
