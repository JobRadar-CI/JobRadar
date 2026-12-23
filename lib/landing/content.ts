/**
 * All texts of the public home page (docs/LANDING_PAGE.md). Edit here, not in the
 * components. No invented testimonial, user count or company logo; the screens are real
 * captures of the app and are labelled as using sample data.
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
  text: "Un CV professionnel en PDF, les offres qui te correspondent et le suivi de tes candidatures. Tout sur ton téléphone.",
  cta: "Commencer gratuitement",
  ctaSignedIn: "Ouvrir mon espace",
  secondary: "Voir comment ça marche",
  reassurance: [
    "Gratuit pour commencer",
    "Sans carte bancaire",
    "Android et iPhone",
  ],
} as const;

export const SHOTS_NOTE =
  "Captures réelles de l’application, avec des données d’exemple.";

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
  eyebrow: "Comment ça marche",
  title: "3 étapes vers ton prochain emploi",
  cta: "Créer mon CV gratuitement",
  items: [
    {
      title: "Fais un CV qui donne envie de t’appeler",
      text: "Dépose ton CV ou réponds à quelques questions. Radar le met en forme.",
      points: [
        "20 modèles, avec ou sans photo",
        "Rien n’est inventé : tu valides chaque changement",
        "PDF lisible par les logiciels de recrutement",
      ],
      shot: "modeles-cv",
      alt: "Écran de choix du modèle de CV",
    },
    {
      title: "Trouve les offres faites pour toi",
      text: "Radar compare chaque offre à ce que tu cherches et te dit pourquoi elle te va.",
      points: [
        "Compétences, ville et contrat vérifiés d’un coup d’œil",
        "Les offres suspectes sont signalées",
        "Alertes quand une offre te correspond",
      ],
      shot: "offres",
      alt: "Écran de la liste des offres avec une offre signalée suspecte",
    },
    {
      title: "Suis tes candidatures jusqu’à l’embauche",
      text: "Tu sais où tu as postulé, qui relancer et comment préparer l’entretien.",
      points: [
        "Un statut pour chaque candidature",
        "Des rappels pour relancer au bon moment",
        "Des questions d’entretien pour t’entraîner",
      ],
      shot: "candidatures",
      alt: "Écran de suivi des candidatures",
    },
  ],
} as const;

export const FEATURES = {
  title: "Un coach emploi dans ta poche",
  items: [
    {
      icon: "file",
      title: "CV refait en PDF",
      text: "20 modèles lisibles par les recruteurs, prêts à envoyer.",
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
