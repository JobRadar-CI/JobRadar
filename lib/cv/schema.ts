import { z } from "zod";

/** Month precision is enough for a CV: "2021-03". `null` end means "today". */
const yearMonth = z.string().regex(/^\d{4}(-\d{2})?$/);

export const experienceSchema = z.object({
  title: z.string().max(160),
  company: z.string().max(160).nullable(),
  city: z.string().max(80).nullable(),
  start: yearMonth.nullable(),
  end: yearMonth.nullable(),
  current: z.boolean(),
  bullets: z.array(z.string().max(400)).max(20),
});

export const educationSchema = z.object({
  degree: z.string().max(200),
  school: z.string().max(200).nullable(),
  year: z
    .string()
    .regex(/^\d{4}$/)
    .nullable(),
});

export const projectSchema = z.object({
  name: z.string().max(160),
  description: z.string().max(400).nullable(),
  link: z.string().max(200).nullable(),
});

export const volunteeringSchema = z.object({
  role: z.string().max(160),
  organization: z.string().max(160).nullable(),
  start: yearMonth.nullable(),
  end: yearMonth.nullable(),
  description: z.string().max(400).nullable(),
});

/**
 * Structured CV (CLAUDE.md §11). Every value comes from the user's document or from
 * an answer the user gave: nothing is invented.
 */
export const cvProfileSchema = z.object({
  identity: z.object({
    fullName: z.string().max(120).nullable(),
    email: z.string().max(200).nullable(),
    phone: z.string().max(40).nullable(),
    city: z.string().max(80).nullable(),
  }),
  headline: z.string().max(200).nullable(),
  summary: z.string().max(1500).nullable(),
  experiences: z.array(experienceSchema).max(30),
  education: z.array(educationSchema).max(15),
  skills: z.array(z.string().max(80)).max(60),
  languages: z.array(z.string().max(60)).max(15),
  certifications: z.array(z.string().max(160)).max(20),
  // Optional sections of the CV builder (M3). Absent on older CVs.
  projects: z.array(projectSchema).max(15).optional(),
  volunteering: z.array(volunteeringSchema).max(10).optional(),
  licenses: z.array(z.string().max(80)).max(10).optional(),
  interests: z.array(z.string().max(80)).max(15).optional(),
  /** Prints « Références disponibles sur demande »: never a name or a number. */
  referencesOnRequest: z.boolean().optional(),
  custom: z
    .object({
      title: z.string().max(60),
      items: z.array(z.string().max(300)).max(15),
    })
    .nullable()
    .optional(),
});
export type CvProfile = z.infer<typeof cvProfileSchema>;
export type CvProject = z.infer<typeof projectSchema>;
export type CvVolunteering = z.infer<typeof volunteeringSchema>;
export type CvExperience = z.infer<typeof experienceSchema>;
export type CvEducation = z.infer<typeof educationSchema>;

export const emptyCvProfile = (): CvProfile => ({
  identity: { fullName: null, email: null, phone: null, city: null },
  headline: null,
  summary: null,
  experiences: [],
  education: [],
  skills: [],
  languages: [],
  certifications: [],
});

export const criterionSchema = z.object({
  id: z.enum([
    "summary",
    "metrics",
    "length",
    "dates",
    "skills",
    "contact",
    "ats",
  ]),
  label: z.string(),
  points: z.number().int(),
  max: z.number().int(),
});
export type Criterion = z.infer<typeof criterionSchema>;

export const questionSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,60}$/),
  /** Radar's question; `**bold**` marks the company or detail it refers to. */
  text: z.string().max(300),
  why: z.string().max(300),
  quickReplies: z.array(z.string().max(80)).max(6),
  placeholder: z.string().max(120),
});
export type CvQuestion = z.infer<typeof questionSchema>;

export const cvAnalysisSchema = z.object({
  score: z.number().int().min(0).max(100),
  verdict: z.string(),
  verdictDetail: z.string(),
  criteria: z.array(criterionSchema),
  strengths: z.array(z.string()).max(5),
  improvements: z.array(z.string()).max(6),
  questions: z.array(questionSchema).min(1).max(8),
  /** Score Radar expects once the questions are answered. */
  targetScore: z.number().int().min(0).max(100),
  pages: z.number().int().nullable(),
  source: z.enum(["pdf", "docx", "image", "none"]),
});
export type CvAnalysis = z.infer<typeof cvAnalysisSchema>;

export const answersSchema = z.record(z.string(), z.string().max(600));
export type CvAnswers = z.infer<typeof answersSchema>;
