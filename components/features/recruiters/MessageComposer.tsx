"use client";

import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  sendMessageAction,
  type MessageState,
} from "@/lib/recruiters/candidate-actions";
import {
  MESSAGE_TEMPLATES,
  TEMPLATE_LABELS,
  templateText,
  type MessageTemplate,
} from "@/lib/recruiters/pipeline";

/** M5 · Message templates the recruiter edits before sending. */
export function MessageComposer({
  inboundId,
  candidate,
  job,
  company,
  interviewAt,
  interviewPlace,
}: {
  inboundId: string;
  candidate: string | null;
  job: string;
  company: string;
  interviewAt: string | null;
  interviewPlace: string | null;
}) {
  const [state, action] = useActionState<MessageState, FormData>(
    sendMessageAction,
    { status: "idle", message: "" },
  );
  const ctx = {
    candidate,
    job,
    company,
    interviewAt: interviewAt ? new Date(interviewAt) : null,
    interviewPlace,
  };
  const [template, setTemplate] = useState<MessageTemplate>(
    interviewAt ? "interview" : "free",
  );
  const [body, setBody] = useState(() => templateText(template, ctx));

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="inboundId" value={inboundId} />
      <label className="flex flex-col gap-1 text-sm font-semibold text-navy">
        Modèle
        <select
          name="template"
          value={template}
          onChange={(e) => {
            const next = e.target.value as MessageTemplate;
            setTemplate(next);
            setBody(templateText(next, ctx));
          }}
          className="min-h-12 rounded-field border border-line bg-white px-3 text-base font-normal"
        >
          {MESSAGE_TEMPLATES.map((t) => (
            <option key={t} value={t}>
              {TEMPLATE_LABELS[t]}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-semibold text-navy">
        Message
        <textarea
          name="body"
          rows={8}
          maxLength={2000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="rounded-field border border-line bg-white px-3 py-2 text-base font-normal"
        />
      </label>
      {state.status !== "idle" ? (
        <p
          role={state.status === "ok" ? "status" : "alert"}
          className={
            state.status === "ok"
              ? "rounded-field bg-mint-100 px-4 py-3 text-sm font-semibold text-mint-700"
              : "rounded-field bg-danger-50 px-4 py-3 text-sm font-semibold text-[#b3262b]"
          }
        >
          {state.message}
        </p>
      ) : null}
      <SubmitButton pendingLabel="Envoi…">Envoyer au candidat</SubmitButton>
      <p className="text-sm text-muted">
        Le candidat le lit dans sa candidature sur JobRadar.
      </p>
    </form>
  );
}
