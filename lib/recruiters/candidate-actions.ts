"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { emailSender } from "@/lib/notifications/email";
import { withinRateLimit } from "@/lib/security/rate-limit";
import {
  checkInterviewDate,
  interviewSchema,
  MESSAGE_TEMPLATES,
  stageSchema,
  type Stage,
} from "./pipeline";
import { getRecruiterSpace } from "./queries";

const id = z.uuid();

export type StageResult = { ok: true } | { ok: false; message: string };

function refresh(inboundId: string) {
  revalidatePath("/recrutement/candidats");
  revalidatePath(`/recrutement/candidats/${inboundId}`);
  revalidatePath("/recrutement");
}

/** M5 · Moves a candidate in the pipeline (optimistic on the client). */
export async function setStageAction(
  inboundId: string,
  stage: Stage,
  interview?: { at: string; place: string },
): Promise<StageResult> {
  const target = id.safeParse(inboundId);
  const next = stageSchema.safeParse(stage);
  if (!target.success || !next.success)
    return { ok: false, message: "Candidature introuvable." };
  const space = await getRecruiterSpace();
  if (!space)
    return { ok: false, message: "Ta session a expiré. Reconnecte-toi." };
  const update: {
    status: Stage;
    interview_at?: string;
    interview_place?: string;
  } = { status: next.data };
  if (next.data === "interview") {
    const parsed = interviewSchema.safeParse(interview ?? {});
    if (!parsed.success)
      return {
        ok: false,
        message:
          parsed.error.issues[0]?.message ?? "Indique la date et le lieu.",
      };
    const problem = checkInterviewDate(parsed.data.at);
    if (problem) return { ok: false, message: problem };
    update.interview_at = parsed.data.at.toISOString();
    update.interview_place = parsed.data.place;
  }
  const { data, error } = await space.db
    .from("inbound_applications")
    .update(update)
    .eq("id", target.data)
    .eq("company_id", space.company.id)
    .select("id");
  if (error || !data?.length) {
    if (error)
      console.warn(`[pipeline] stage failed code=${error.code ?? "unknown"}`);
    return { ok: false, message: "Ça n’a pas marché. Réessaie." };
  }
  refresh(target.data);
  return { ok: true };
}

export type NoteState = { status: "idle" | "ok" | "error"; message: string };

/** M5 · Internal note, never shown to the candidate. */
export async function saveNoteAction(
  _prev: NoteState,
  form: FormData,
): Promise<NoteState> {
  const parsed = z
    .object({ inboundId: z.uuid(), note: z.string().trim().max(2000) })
    .safeParse({
      inboundId: form.get("inboundId"),
      note: form.get("note") ?? "",
    });
  if (!parsed.success)
    return {
      status: "error",
      message: "Note trop longue (2 000 caractères au plus).",
    };
  const space = await getRecruiterSpace();
  if (!space) return { status: "error", message: "Ta session a expiré." };
  const { error } = await space.db
    .from("inbound_applications")
    .update({ note: parsed.data.note || null })
    .eq("id", parsed.data.inboundId)
    .eq("company_id", space.company.id);
  if (error)
    return {
      status: "error",
      message: "La note n’a pas été enregistrée. Réessaie.",
    };
  refresh(parsed.data.inboundId);
  return { status: "ok", message: "Note enregistrée." };
}

export type MessageState = { status: "idle" | "ok" | "error"; message: string };

const messageSchema = z.object({
  inboundId: z.uuid(),
  template: z.enum(MESSAGE_TEMPLATES).catch("free"),
  body: z
    .string()
    .trim()
    .min(10, "Écris un message d’au moins 10 caractères.")
    .max(2000, "Message trop long (2 000 caractères au plus)."),
});

/** M5 · A message to the candidate: shown in their application, e-mail simulated. */
export async function sendMessageAction(
  _prev: MessageState,
  form: FormData,
): Promise<MessageState> {
  const parsed = messageSchema.safeParse({
    inboundId: form.get("inboundId"),
    template: form.get("template"),
    body: form.get("body") ?? "",
  });
  if (!parsed.success)
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Vérifie le message.",
    };
  const space = await getRecruiterSpace();
  if (!space) return { status: "error", message: "Ta session a expiré." };
  if (!(await withinRateLimit(space.db, "recruiter_message")))
    return {
      status: "error",
      message: "Trop de messages en peu de temps. Réessaie plus tard.",
    };
  const { data: inbound } = await space.db
    .from("inbound_applications")
    .select("id, candidate_email")
    .eq("id", parsed.data.inboundId)
    .eq("company_id", space.company.id)
    .maybeSingle();
  if (!inbound) return { status: "error", message: "Candidature introuvable." };
  const { error } = await space.db.from("recruiter_messages").insert({
    inbound_id: inbound.id,
    sender_id: space.userId,
    body: parsed.data.body,
    template: parsed.data.template,
  });
  if (error) {
    console.warn(`[messages] send failed code=${error.code ?? "unknown"}`);
    return {
      status: "error",
      message: "Le message n’est pas parti. Réessaie.",
    };
  }
  if (inbound.candidate_email) {
    await emailSender()?.send({
      to: inbound.candidate_email,
      subject: `${space.company.name} t’a écrit sur JobRadar`,
      text: `${parsed.data.body}\n\nRéponds et suis ta candidature dans JobRadar, onglet Candidatures.`,
    });
  }
  refresh(inbound.id);
  return {
    status: "ok",
    message: "Message envoyé. Le candidat le voit dans sa candidature.",
  };
}
