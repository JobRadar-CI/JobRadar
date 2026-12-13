import { cvProfileSchema, type CvProfile } from "./schema";

/**
 * Applies the "Modifier un passage" form to a CV. Dates are kept from the CV (they are
 * not editable here); an experience or a degree whose title is emptied is removed.
 * Returns null when the result does not fit the CV schema (e.g. a text far too long).
 */
export function profileFromForm(
  base: CvProfile,
  form: FormData,
): CvProfile | null {
  const text = (name: string) => {
    const value = form.get(name);
    return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  };
  const optional = (name: string) => text(name) || null;
  const lines = (name: string) => {
    const value = form.get(name);
    if (typeof value !== "string") return [];
    return value
      .split(/\r?\n/)
      .map((line) =>
        line
          .replace(/^[\s•\-–*]+/, "")
          .replace(/\s+/g, " ")
          .trim(),
      )
      .filter(Boolean);
  };
  const list = (name: string) =>
    lines(name)
      .flatMap((line) => line.split(/\s*[,;]\s*/))
      .filter(Boolean);

  const next: CvProfile = {
    identity: {
      fullName: optional("fullName"),
      email: optional("email"),
      phone: optional("phone"),
      city: optional("city"),
    },
    headline: optional("headline"),
    summary: optional("summary"),
    experiences: base.experiences
      .map((job, i) => ({
        ...job,
        title: text(`exp-${i}-title`),
        company: optional(`exp-${i}-company`),
        city: optional(`exp-${i}-city`),
        bullets: lines(`exp-${i}-bullets`),
      }))
      .filter((job) => job.title),
    education: base.education
      .map((edu, i) => ({
        ...edu,
        degree: text(`edu-${i}-degree`),
        school: optional(`edu-${i}-school`),
      }))
      .filter((edu) => edu.degree),
    skills: list("skills"),
    languages: list("languages"),
    certifications: lines("certifications"),
  };
  const parsed = cvProfileSchema.safeParse(next);
  return parsed.success ? parsed.data : null;
}
