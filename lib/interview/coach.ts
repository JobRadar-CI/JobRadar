import type { InterviewQuestion } from "./questions";

/**
 * Feedback on a practice answer (chantier 5). Behind an interface so the main model
 * can take over once the AI provider is approved (CLAUDE.md §0, §9). The rule-based coach
 * uses simple, visible criteria and never invents anything about the user.
 */

export type InterviewFeedback = {
  strengths: string[];
  improvements: string[];
};

export interface InterviewCoach {
  review(
    question: InterviewQuestion,
    answer: string,
  ): Promise<InterviewFeedback>;
}

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’]/g, "'");

export const ANSWER_WORDS = { short: 25, long: 230 };

export function reviewByRules(
  question: InterviewQuestion,
  answer: string,
): InterviewFeedback {
  const text = fold(answer);
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const strengths: string[] = [];
  const improvements: string[] = [];

  if (words < ANSWER_WORDS.short)
    improvements.push(
      "Développe un peu : la situation, ce que tu as fait, puis le résultat.",
    );
  else if (words > ANSWER_WORDS.long)
    improvements.push(
      "C’est long : vise 1 à 2 minutes à l’oral. Garde l’exemple le plus fort.",
    );
  else strengths.push("Bonne longueur : le recruteur a le temps de suivre.");

  if (/\bj'|\bje\b|\bmoi\b/.test(text))
    strengths.push("Tu parles de ce que toi, tu as fait.");
  else
    improvements.push(
      "Parle de toi : « j’ai organisé », « j’ai proposé », pas seulement « on ».",
    );

  if (/\d/.test(text)) strengths.push("Un chiffre rend ta réponse concrète.");
  else if (question.id !== "questions")
    improvements.push(
      "Ajoute un chiffre si tu peux : un délai, une quantité, un résultat.",
    );

  if (question.id === "questions") {
    if (answer.includes("?"))
      strengths.push("Tu poses de vraies questions : ça montre ton intérêt.");
    else
      improvements.push(
        "Prépare 2 vraies questions, par exemple sur les missions des premiers mois.",
      );
  } else if (
    /resultat|ainsi|donc|grace a|ce qui a permis|a permis|reduit|augmente|atteint|gagne|economise|ameliore|reussi/.test(
      text,
    )
  )
    strengths.push("Tu termines par un résultat.");
  else
    improvements.push("Termine par le résultat : ce qui a changé grâce à toi.");

  if (
    /nul|incompetent|mauvais patron|patron etait|ils ne savent|je deteste|injuste/.test(
      text,
    )
  )
    improvements.push(
      "Évite de critiquer un ancien employeur : reste factuel et positif.",
    );

  return { strengths, improvements };
}

export const ruleCoach: InterviewCoach = {
  review: async (question, answer) => reviewByRules(question, answer),
};

/** The rule-based coach until a model is approved (no external call). */
export function getInterviewCoach(): InterviewCoach {
  return ruleCoach;
}
