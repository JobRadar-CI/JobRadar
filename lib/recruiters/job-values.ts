export type JobValues = {
  title: string;
  contractType: string;
  city: string;
  workMode: string;
  salaryMin: string;
  salaryMax: string;
  description: string;
  missions: string;
  requirements: string;
  skills: string[];
  applyMode: string;
  applyEmail: string;
  applyUrl: string;
  questions: string[];
  deadline: string;
};

export const isoDay = (d: Date) => d.toISOString().slice(0, 10);
export function emptyJobValues(now = new Date()): JobValues {
  return {
    title: "",
    contractType: "",
    city: "",
    workMode: "on_site",
    salaryMin: "",
    salaryMax: "",
    description: "",
    missions: "",
    requirements: "",
    skills: [],
    applyMode: "jobradar",
    applyEmail: "",
    applyUrl: "",
    questions: [],
    deadline: isoDay(new Date(now.getTime() + 30 * 86_400_000)),
  };
}

import type { RecruiterJob } from "./jobs";

/** An offer as the wizard edits it. */
export function jobToValues(job: RecruiterJob, now = new Date()): JobValues {
  const deadline =
    job.expiresAt && Date.parse(job.expiresAt) > now.getTime() + 86_400_000
      ? job.expiresAt.slice(0, 10)
      : new Date(now.getTime() + 30 * 86_400_000).toISOString().slice(0, 10);
  return {
    title: job.title,
    contractType: job.contractType ?? "",
    city: job.city ?? "",
    workMode: job.workMode ?? "on_site",
    salaryMin: job.salaryMin?.toString() ?? "",
    salaryMax: job.salaryMax?.toString() ?? "",
    description: job.description ?? "",
    missions: job.missions ?? "",
    requirements: job.requirements ?? "",
    skills: job.skills.slice(0, 15),
    applyMode: job.applyMode ?? "jobradar",
    applyEmail: job.applyEmail ?? "",
    applyUrl: job.applyUrl ?? "",
    questions: job.questions,
    deadline,
  };
}
