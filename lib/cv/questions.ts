import { formatMonthIndex } from "./dates";
import { normalize } from "./parse-text";
import { hasMetric, type Gap } from "./score";
import type { CvProfile, CvQuestion } from "./schema";

/**
 * Radar's targeted questions (CLAUDE.md §1: 5 to 8). Each one fills a gap found in the
 * CV; the answers are the only new facts Radar may use when rewriting it (lot 4).
 */

const WHY_METRIC =
  "Un chiffre rend ton expérience bien plus parlante pour un recruteur.";

/** `label` is how the answer appears on the rewritten CV: "Commandes traitées par jour : 100 à 200". */
type MetricTemplate = {
  test: RegExp;
  ask: string;
  replies: string[];
  label: string;
};

const METRIC_TEMPLATES: MetricTemplate[] = [
  {
    test: /logisti|entrepot|stock|magasin|commande|approvision|transport|livraison|supply/,
    ask: "combien de commandes gérais-tu en moyenne par jour ?",
    label: "Commandes traitées par jour en moyenne",
    replies: ["Moins de 50", "50 à 100", "100 à 200", "Plus de 200"],
  },
  {
    test: /commerc|vente|vendeu|sales|client|business|marketing|caiss/,
    ask: "combien de clients suivais-tu en moyenne par mois ?",
    label: "Clients suivis par mois",
    replies: ["Moins de 20", "20 à 50", "50 à 100", "Plus de 100"],
  },
  {
    test: /compta|financ|audit|tresor|fiscal|paie|banque|credit/,
    ask: "combien de dossiers ou d'opérations traitais-tu par mois ?",
    label: "Dossiers ou opérations traités par mois",
    replies: ["Moins de 100", "100 à 500", "500 à 1 000", "Plus de 1 000"],
  },
  {
    test: /enseign|professeur|formateur|instituteur/,
    ask: "combien d'élèves ou d'apprenants avais-tu en charge ?",
    label: "Élèves ou apprenants encadrés",
    replies: ["Moins de 20", "20 à 40", "40 à 80", "Plus de 80"],
  },
];

const DEFAULT_METRIC: MetricTemplate = {
  test: /.*/,
  ask: "combien de personnes travaillaient sous ta responsabilité ?",
  label: "Personnes encadrées",
  replies: [
    "Personne, je travaillais seul(e)",
    "2 à 5",
    "6 à 15",
    "Plus de 15",
  ],
};

const CITY_Q: CvQuestion = {
  id: "city",
  text: "Dans quelle ville veux-tu travailler ?",
  why: "Radar te montre d'abord les offres proches de chez toi.",
  quickReplies: [
    "Abidjan",
    "Bouaké",
    "Yamoussoukro",
    "Partout en Côte d'Ivoire",
  ],
  placeholder: "Par exemple : Abidjan, Cocody ou Plateau",
};

const AVAILABILITY_Q: CvQuestion = {
  id: "availability",
  text: "Quand peux-tu commencer un nouveau poste ?",
  why: "Radar filtre les offres selon ta disponibilité.",
  quickReplies: [
    "Tout de suite",
    "Sous 1 mois",
    "Sous 3 mois",
    "Je suis en poste, je regarde",
  ],
  placeholder: "Par exemple : après mon préavis d'un mois",
};

const SALARY_Q: CvQuestion = {
  id: "salary",
  text: "Quel salaire mensuel vises-tu ?",
  why: "Pour te montrer en priorité les offres qui correspondent à tes attentes.",
  quickReplies: [
    "Moins de 200 000 FCFA",
    "200 000 à 400 000 FCFA",
    "400 000 à 700 000 FCFA",
    "Plus de 700 000 FCFA",
  ],
  placeholder: "Par exemple : 350 000 FCFA net",
};

const LANGUAGES_Q: CvQuestion = {
  id: "languages",
  text: "Quelles langues parles-tu ?",
  why: "Beaucoup d'offres demandent l'anglais : autant le montrer si tu le parles.",
  quickReplies: [
    "Français",
    "Français et anglais",
    "Français et une langue locale",
  ],
  placeholder: "Par exemple : français courant, anglais intermédiaire, baoulé",
};

const SKILLS_Q: CvQuestion = {
  id: "skills",
  text: "Quels logiciels ou outils maîtrises-tu ?",
  why: "Les recruteurs et leurs logiciels cherchent ces mots-clés dans ton CV.",
  quickReplies: [
    "Word et Excel",
    "Excel avancé",
    "Un logiciel de gestion (SAP, Sage…)",
    "Les réseaux sociaux",
  ],
  placeholder: "Par exemple : Excel (tableaux croisés), Sage, WordPress",
};

function targetRoleQuestion(latestTitle: string | null): CvQuestion {
  return {
    id: "target-role",
    text: "Quel poste vises-tu en priorité ?",
    why: "Le profil en haut de ton CV partira de cette réponse.",
    quickReplies: latestTitle
      ? [
          latestTitle,
          "Le même métier, avec plus de responsabilités",
          "Je veux changer de métier",
        ]
      : ["Logistique", "Commerce et vente", "Comptabilité", "Informatique"],
    placeholder: "Par exemple : responsable logistique",
  };
}

export function metricTemplateFor(title: string): MetricTemplate {
  return (
    METRIC_TEMPLATES.find((t) => t.test.test(normalize(title))) ??
    DEFAULT_METRIC
  );
}

/** The 3 most recent jobs: `metric-1` is asked about the first one, and so on. */
export function recentExperiences(profile: CvProfile) {
  return profile.experiences
    .map((job, index) => ({ ...job, index }))
    .sort((a, b) => (b.start ?? "").localeCompare(a.start ?? ""))
    .slice(0, 3);
}

function metricQuestion(
  index: number,
  title: string,
  company: string | null,
): CvQuestion {
  const template = metricTemplateFor(title);
  const where = company ?? title;
  return {
    id: `metric-${index}`,
    text: `Chez **${where}**, ${template.ask}`,
    why: WHY_METRIC,
    quickReplies: template.replies,
    placeholder:
      "Précise avec tes mots, par exemple : environ 150, sur 3 sites",
  };
}

function gapQuestion(index: number, gap: Gap): CvQuestion {
  return {
    id: `gap-${index}`,
    text: `Que faisais-tu entre **${formatMonthIndex(gap.from)}** et **${formatMonthIndex(gap.to)}** ?`,
    why: "Une période expliquée rassure le recruteur ; une période vide l'inquiète.",
    quickReplies: [
      "Une formation",
      "Je cherchais un emploi",
      "Des missions en freelance",
      "Une raison personnelle",
    ],
    placeholder: "Par exemple : formation en gestion de stock à l'INFAS",
  };
}

/** The 8 questions used to build a first CV when the user has none. */
export function questionsWithoutCv(): CvQuestion[] {
  return [
    targetRoleQuestion(null),
    {
      id: "last-job",
      text: "Quel a été ton dernier emploi ou stage, et chez qui ?",
      why: "C'est le cœur de ton CV : Radar en fera une expérience bien présentée.",
      quickReplies: ["Je n'ai pas encore travaillé"],
      placeholder:
        "Par exemple : magasinier chez Lagune Logistique, 2022 à 2024",
    },
    {
      id: "education",
      text: "Quel est ton diplôme le plus élevé ?",
      why: "Beaucoup d'offres demandent un niveau d'études minimum.",
      quickReplies: ["BEPC", "BAC", "BTS ou DUT", "Licence", "Master ou plus"],
      placeholder: "Par exemple : BTS en logistique, 2021",
    },
    SKILLS_Q,
    LANGUAGES_Q,
    CITY_Q,
    AVAILABILITY_Q,
    SALARY_Q,
  ];
}

/** Picks 5 to 8 questions, most useful first, from what the CV lacks. */
export function buildQuestions(profile: CvProfile, gaps: Gap[]): CvQuestion[] {
  if (
    !profile.experiences.length &&
    !profile.education.length &&
    !profile.skills.length
  ) {
    return questionsWithoutCv();
  }
  const questions: CvQuestion[] = [];
  const recent = recentExperiences(profile);

  recent.forEach((job, i) => {
    if (!job.bullets.some(hasMetric))
      questions.push(metricQuestion(i + 1, job.title, job.company));
  });
  gaps.slice(0, 2).forEach((gap, i) => questions.push(gapQuestion(i + 1, gap)));
  if (!profile.summary)
    questions.push(targetRoleQuestion(recent[0]?.title ?? null));
  if (profile.skills.length < 5) questions.push(SKILLS_Q);
  if (!profile.languages.length) questions.push(LANGUAGES_Q);

  for (const filler of [AVAILABILITY_Q, CITY_Q, SALARY_Q]) {
    if (questions.length >= 6) break;
    questions.push(filler);
  }
  return questions.slice(0, 8);
}
