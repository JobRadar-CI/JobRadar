import type {
  ApplicationDetail,
  ApplicationSummary,
} from "@/lib/applications/queries";
import { salaryLabel } from "@/lib/jobs/display";
import { detectIntent, searchFilters, type Intent } from "./intents";
import {
  getApplicationTool,
  getProfile,
  latestApplications,
  searchJobs,
  trackApplication,
  type ToolContext,
} from "./tools";
import type {
  AgentLink,
  ChatContext,
  MessageContent,
  Simulation,
} from "./types";

/**
 * Demo Radar (no AI call): recognises what the user asks, calls the same tools the
 * model will use, and answers with short French messages built from the user's data.
 * Nothing is invented: when a fact is missing, Radar says so or asks.
 */

const MAIN_SUGGESTIONS = [
  "Trouve-moi des offres",
  "Prépare un entretien",
  "Relancer un recruteur",
  "Mon CV",
];

const QUESTIONS: Record<string, string[]> = {
  "Logistique et transport": [
    "Un retard fournisseur bloque une livraison : que fais-tu ?",
    "Comment fiabilises-tu un inventaire ?",
    "Quels indicateurs suis-tu chaque semaine ?",
  ],
  "Commerce et vente": [
    "Comment prépares-tu une visite chez un nouveau client ?",
    "Un client trouve ton prix trop cher : que lui réponds-tu ?",
    "Raconte une vente dont tu es fier ou fière, avec le résultat.",
  ],
  "Comptabilité et finance": [
    "Comment prépares-tu une clôture mensuelle ?",
    "Tu trouves un écart en rapprochement bancaire : que fais-tu ?",
    "Quels contrôles fais-tu avant de valider un paiement ?",
  ],
  "Informatique et numérique": [
    "Décris un projet technique dont tu es fier ou fière.",
    "Comment cherches-tu la cause d’une panne en production ?",
    "Comment expliques-tu un sujet technique à une personne non technique ?",
  ],
  Santé: [
    "Comment gères-tu plusieurs patients urgents en même temps ?",
    "Un patient refuse un soin : que fais-tu ?",
    "Comment assures-tu la transmission avec l’équipe suivante ?",
  ],
};
const GENERIC_QUESTIONS = [
  "Présente-toi en une minute.",
  "Pourquoi veux-tu ce poste chez nous ?",
  "Raconte une difficulté au travail et comment tu l’as résolue.",
];

export function interviewQuestions(category: string | null): string[] {
  return (category && QUESTIONS[category]) || GENERIC_QUESTIONS;
}

/** Short, honest feedback on a practice answer (no AI: simple, visible criteria). */
export function simulationFeedback(answer: string): string {
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const tips: string[] = [];
  if (words < 15) {
    tips.push(
      "Développe un peu plus : la situation, ce que tu as fait, puis le résultat.",
    );
  } else {
    tips.push("Bonne longueur : le recruteur a le temps de comprendre.");
  }
  if (/\d/.test(answer))
    tips.push("Bien : un chiffre rend ta réponse concrète.");
  else tips.push("Ajoute un chiffre si tu peux (délai, quantité, résultat).");
  if (!/\b(je|j['’])/i.test(answer)) {
    tips.push("Parle de toi : dis « j’ai fait », pas seulement « on ».");
  }
  return tips.map((t) => `• ${t}`).join("\n");
}

export function salaryAdvice(
  job: {
    salaryMin: number | null;
    salaryMax: number | null;
    title: string;
  } | null,
  expectation: number | null,
): string {
  const lines: string[] = [];
  if (job && (job.salaryMin || job.salaryMax)) {
    lines.push(
      `L’offre « ${job.title} » indique ${salaryLabel(job.salaryMin, job.salaryMax)}. Reste dans cette fourchette et vise le haut si ton expérience correspond bien.`,
    );
  } else {
    lines.push(
      "L’offre ne précise pas de salaire, et je ne veux pas t’inventer un chiffre. Renseigne-toi auprès de personnes qui font ce métier et prépare une fourchette, pas un chiffre unique.",
    );
  }
  if (expectation) {
    lines.push(
      `Dans ton profil, tu as indiqué ${salaryLabel(expectation, null)} : garde-le comme repère.`,
    );
  }
  lines.push(
    "Pendant l’entretien, laisse le recruteur parler de salaire en premier si possible, puis réponds avec calme.",
  );
  return lines.join("\n\n");
}

const DRESS_TIPS = [
  "Une tenue propre et repassée, plutôt sobre : chemise ou haut uni, pantalon ou jupe classique.",
  "Pour un bureau ou une banque : costume ou tailleur si tu en as un ; pour un entrepôt ou un chantier, une tenue simple et soignée suffit.",
  "Arrive 10 minutes en avance, avec ton CV imprimé et ta pièce d’identité.",
  "Téléphone en silencieux, et salue chaque personne que tu rencontres.",
];

const SCAM_TEXT = [
  "Attention : une vraie entreprise ne demande jamais d’argent pour postuler.",
  "Méfie-toi si l’offre demande des frais (dossier, formation, tenue), promet un salaire trop beau, donne seulement un numéro personnel, ou si l’entreprise est introuvable.",
  "Ne donne jamais tes papiers ni de l’argent avant d’avoir rencontré l’entreprise dans ses locaux. Sur JobRadar, ces offres portent la mention « Suspecte ».",
].join("\n\n");

function jobLabel(app: { job: ApplicationSummary["job"] }): string {
  const j = app.job;
  if (!j) return "cette offre";
  return `${j.title}${j.company ? ` chez ${j.company}` : ""}`;
}

type Ctx = ToolContext & { context?: ChatContext };

async function contextApplication(
  ctx: Ctx,
  prefer?: (a: ApplicationSummary) => boolean,
): Promise<ApplicationDetail | null> {
  if (ctx.context?.candidature) {
    return getApplicationTool(ctx, { application_id: ctx.context.candidature });
  }
  const apps = await latestApplications(ctx);
  const pick = (prefer && apps.find(prefer)) ?? null;
  return pick ? getApplicationTool(ctx, { application_id: pick.id }) : null;
}

const reply = (
  text: string,
  extra: Omit<MessageContent, "text"> = {},
): MessageContent => ({ text, ...extra });

async function interview(
  ctx: Ctx,
  firstName: string | null,
): Promise<MessageContent> {
  const app = await contextApplication(ctx, (a) => a.status === "interview");
  const questions = interviewQuestions(app?.job?.category ?? null);
  const intro = app
    ? `${firstName ? `Bravo ${firstName} ! ` : "Bravo ! "}Pour ton entretien (${jobLabel(app)}), attends-toi à ces 3 questions :`
    : "Voici 3 questions que les recruteurs posent souvent :";
  return reply(
    `${intro}\n\n${questions.map((q, i) => `${i + 1}. ${q}`).join("\n")}\n\nOn fait une simulation ? Je joue le recruteur.`,
    {
      suggestions: [
        "Oui, on simule",
        "Conseils de tenue",
        "Salaire à demander",
      ],
      ...(app ? { simulation: { applicationId: app.id, step: 0 } } : {}),
    },
  );
}

async function simulate(
  ctx: Ctx,
  sim: Simulation | null,
): Promise<MessageContent> {
  const app = sim?.applicationId
    ? await getApplicationTool(ctx, { application_id: sim.applicationId })
    : await contextApplication(ctx, (a) => a.status === "interview");
  const questions = interviewQuestions(app?.job?.category ?? null);
  return reply(
    `C’est parti, je suis le recruteur${app?.job?.company ? ` de ${app.job.company}` : ""}. Réponds comme en vrai, je te donne mon avis après chaque réponse.\n\nQuestion 1 : ${questions[0]}`,
    {
      simulation: { applicationId: app?.id ?? null, step: 1 },
      suggestions: ["Stop"],
    },
  );
}

async function simulationAnswer(
  ctx: Ctx,
  sim: Simulation,
  answer: string,
): Promise<MessageContent> {
  const app = sim.applicationId
    ? await getApplicationTool(ctx, { application_id: sim.applicationId })
    : null;
  const questions = interviewQuestions(app?.job?.category ?? null);
  const feedback = simulationFeedback(answer);
  if (sim.step >= questions.length) {
    return reply(
      `Mon avis :\n${feedback}\n\nBravo, simulation terminée ! Relis tes réponses, ajoute un exemple chiffré à chacune, et tu seras au point le jour J.`,
      {
        suggestions: [
          "Conseils de tenue",
          "Salaire à demander",
          "Recommencer la simulation",
        ],
      },
    );
  }
  return reply(
    `Mon avis :\n${feedback}\n\nQuestion ${sim.step + 1} : ${questions[sim.step]}`,
    {
      simulation: { applicationId: sim.applicationId, step: sim.step + 1 },
      suggestions: ["Stop"],
    },
  );
}

async function followUp(ctx: Ctx): Promise<MessageContent> {
  const app = await contextApplication(
    ctx,
    (a) => a.status === "sent" || a.status === "followed_up",
  );
  if (!app?.drafts) {
    return reply(
      "Tu n’as pas encore de candidature envoyée à relancer. Prépare d’abord une candidature depuis une offre, puis dis-moi quand tu as postulé.",
      { links: [{ href: "/offres", label: "Voir les offres" }] },
    );
  }
  return reply(
    `Voici un message de relance pour ${jobLabel(app)}. Envoie-le toi-même par WhatsApp ou e-mail :\n\n${app.drafts.followUp}\n\nQuand c’est fait, dis-moi « J’ai relancé » et je note la date.`,
    {
      links: [
        {
          href: `/candidatures/${app.id}/preparer`,
          label: "Ouvrir la candidature",
        },
      ],
      suggestions: ["J’ai relancé", "Prépare un entretien"],
    },
  );
}

async function followedUp(ctx: Ctx): Promise<MessageContent> {
  const app = await contextApplication(
    ctx,
    (a) => a.status === "sent" || a.status === "followed_up",
  );
  if (!app) {
    return reply("Je ne trouve pas de candidature envoyée à mettre à jour.", {
      links: [{ href: "/candidatures", label: "Mes candidatures" }],
    });
  }
  const { ok } = await trackApplication(ctx, {
    application_id: app.id,
    status: "followed_up",
  });
  return ok
    ? reply(
        `C’est noté pour ${jobLabel(app)} ! Je te rappellerai dans 7 jours si tu n’as pas de nouvelles.`,
        { links: [{ href: "/candidatures", label: "Mes candidatures" }] },
      )
    : reply(
        "Je n’ai pas réussi à mettre à jour ta candidature. Réessaie depuis la liste.",
        {
          links: [{ href: "/candidatures", label: "Mes candidatures" }],
        },
      );
}

async function letter(ctx: Ctx): Promise<MessageContent> {
  const app = await contextApplication(ctx, (a) => a.status === "prepared");
  if (app) {
    return reply(
      `Ta lettre pour ${jobLabel(app)} est prête, en version standard, courte, formelle, WhatsApp et e-mail.`,
      {
        links: [
          { href: `/candidatures/${app.id}/preparer`, label: "Voir ma lettre" },
          {
            href: `/candidatures/${app.id}/preparer?version=whatsapp`,
            label: "Version WhatsApp",
          },
        ],
      },
    );
  }
  const { jobs } = await searchJobs({ limit: 1 });
  const best = jobs[0];
  return reply(
    "J’écris une lettre pour une offre précise : ouvre l’offre qui t’intéresse et touche « Préparer ma candidature ». J’adapte aussi ton CV.",
    {
      links: best
        ? [
            {
              href: `/offres/${best.id}`,
              label: `Ta meilleure offre : ${best.title}`.slice(0, 80),
            },
          ]
        : [{ href: "/offres", label: "Voir les offres" }],
    },
  );
}

async function search(message: string): Promise<MessageContent> {
  const filters = searchFilters(message);
  const { jobs, total } = await searchJobs({
    query: filters.q,
    city: filters.ville,
    contract: filters.contrat,
    limit: 3,
  });
  const params = new URLSearchParams(
    Object.entries({
      q: filters.q,
      ville: filters.ville,
      contrat: filters.contrat,
    }).filter((e): e is [string, string] => Boolean(e[1])),
  ).toString();
  if (!jobs.length) {
    return reply(
      "Je n’ai pas trouvé d’offre avec ces critères pour l’instant. Essaie un autre métier ou une autre ville, ou regarde toutes les offres.",
      {
        links: [{ href: "/offres", label: "Toutes les offres" }],
        suggestions: ["Trouve-moi des offres", "Offres à Abidjan"],
      },
    );
  }
  const lines = jobs.map(
    (j, i) =>
      `${i + 1}. ${j.title}${j.company ? `, ${j.company}` : ""}${j.score !== null ? ` : ${j.score}/100` : ""}`,
  );
  const intro =
    filters.q || filters.ville || filters.contrat
      ? `J’ai trouvé ${total} offre${total > 1 ? "s" : ""}. Les plus proches de ton profil :`
      : "Tes meilleures offres du moment :";
  return reply(`${intro}\n\n${lines.join("\n")}`, {
    links: [
      ...jobs.map((j) => ({
        href: `/offres/${j.id}`,
        label: j.title.slice(0, 80),
      })),
      {
        href: `/offres${params ? `?${params}` : ""}`,
        label: "Voir toute la liste",
      },
    ] satisfies AgentLink[],
  });
}

/** One demo turn. `last` is Radar's previous message (to continue a simulation). */
export async function demoAgent(
  ctx: Ctx,
  message: string,
  last: MessageContent | null,
): Promise<MessageContent> {
  const intent: Intent | null = detectIntent(message);
  const sim = last?.simulation ?? null;

  // While practising, every message is an answer (it may mention "poste", "offre"…),
  // until the user says stop.
  if (sim && sim.step > 0 && intent !== "stop") {
    return simulationAnswer(ctx, sim, message);
  }
  if (intent === "stop") {
    return reply("D’accord, on arrête là. Tu peux reprendre quand tu veux.", {
      suggestions: MAIN_SUGGESTIONS,
    });
  }

  const profile = await getProfile(ctx);
  switch (
    intent ??
    (ctx.context?.sujet ? topicIntent(ctx.context.sujet) : null)
  ) {
    case "simulate":
      return simulate(ctx, sim);
    case "interview":
      return interview(ctx, profile.firstName);
    case "dress":
      return reply(DRESS_TIPS.map((t) => `• ${t}`).join("\n"), {
        suggestions: ["Oui, on simule", "Salaire à demander"],
      });
    case "salary": {
      const app = await contextApplication(
        ctx,
        (a) => a.status === "interview",
      );
      return reply(salaryAdvice(app?.job ?? null, profile.salaryExpectation), {
        suggestions: ["Oui, on simule", "Conseils de tenue"],
      });
    }
    case "follow_up":
      return followUp(ctx);
    case "followed_up":
      return followedUp(ctx);
    case "letter":
      return letter(ctx);
    case "scam":
      return reply(SCAM_TEXT, {
        links: [{ href: "/offres", label: "Voir les offres" }],
      });
    case "cv":
      return profile.hasCv
        ? reply(
            `Ton CV refait a un score de ${profile.cvScore ?? "–"}/100. Tu peux le relire, le modifier ou le télécharger en PDF. Pour une offre précise, je l’adapte quand tu prépares ta candidature.`,
            {
              links: [
                { href: "/onboarding/cv-refait", label: "Voir mon CV" },
                { href: "/api/cv/pdf", label: "Télécharger en PDF" },
              ],
            },
          )
        : reply(
            "Tu n’as pas encore déposé ton CV. Envoie-le (PDF, Word ou photo) : je l’analyse et je l’améliore avec toi, sans rien inventer.",
            { links: [{ href: "/onboarding/cv", label: "Déposer mon CV" }] },
          );
    case "search":
      return search(message);
    case "thanks":
      return reply("Avec plaisir ! Je suis là si tu as besoin.", {
        suggestions: MAIN_SUGGESTIONS,
      });
    case "help":
      return reply(
        `Bonjour${profile.firstName ? ` ${profile.firstName}` : ""} ! Je suis Radar, ton coach emploi. Je peux :\n• te trouver des offres qui te correspondent\n• préparer une candidature (CV adapté et lettre)\n• t’entraîner à un entretien\n• t’aider à relancer un recruteur`,
        { suggestions: MAIN_SUGGESTIONS },
      );
    default:
      return reply(
        "Je n’ai pas bien compris. Dis-moi par exemple « Trouve-moi un CDI à Abidjan », « Prépare mon entretien » ou « Aide-moi à relancer ».",
        { suggestions: MAIN_SUGGESTIONS },
      );
  }
}

function topicIntent(sujet: NonNullable<ChatContext["sujet"]>): Intent {
  return sujet === "relance"
    ? "follow_up"
    : sujet === "entretien"
      ? "interview"
      : "letter";
}
