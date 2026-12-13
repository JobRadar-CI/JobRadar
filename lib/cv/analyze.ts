import { buildQuestions, questionsWithoutCv } from "./questions";
import { emptyCvProfile, type CvAnalysis, type CvProfile } from "./schema";
import { scoreCv, targetScore, verdictFor } from "./score";

export type AnalyzeInput = {
  profile: CvProfile;
  text: string;
  pages: number | null;
  source: CvAnalysis["source"];
  now?: string;
};

/** Score, strengths, improvements and questions for an extracted CV. */
export function analyzeCv({
  profile,
  text,
  pages,
  source,
  now,
}: AnalyzeInput): CvAnalysis {
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const result = scoreCv({ profile, wordCount, pages, now });
  const { verdict, detail } = verdictFor(result.score);
  const questions = buildQuestions(profile, result.gaps);
  return {
    score: result.score,
    verdict,
    verdictDetail: detail,
    criteria: result.criteria,
    strengths: result.strengths,
    improvements: result.improvements,
    questions,
    targetScore: targetScore(result.score, result.criteria),
    pages,
    source,
  };
}

/** "No CV yet": Radar builds a first CV from 8 questions. */
export function analysisWithoutCv(): CvAnalysis {
  return {
    score: 0,
    verdict: "On part de zéro",
    verdictDetail: "Réponds à 8 questions et Radar te crée ton premier CV.",
    criteria: [],
    strengths: [],
    improvements: [],
    questions: questionsWithoutCv(),
    targetScore: 70,
    pages: null,
    source: "none",
  };
}

export { emptyCvProfile };
