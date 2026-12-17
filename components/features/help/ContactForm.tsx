"use client";

import { CheckCircle2 } from "lucide-react";
import { useActionState } from "react";
import { Input } from "@/components/ui/Input";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { sendContactMessage, type ContactState } from "@/lib/contact/actions";
import { CONTACT_TOPICS } from "@/lib/help/content";

export function ContactForm({ defaultTopic }: { defaultTopic?: string }) {
  const [state, action] = useActionState<ContactState, FormData>(
    sendContactMessage,
    { status: "idle" },
  );
  if (state.status === "sent")
    return (
      <div
        role="status"
        className="flex flex-col items-start gap-2 rounded-card border border-mint-200 bg-mint-100 p-5"
      >
        <CheckCircle2 aria-hidden="true" size={28} className="text-mint-700" />
        <p className="font-display text-lg font-bold text-navy">
          Message envoyé, merci !
        </p>
        <p className="text-base text-navy/80">
          On te répond dès que possible, par e-mail ou par téléphone selon ce
          que tu nous as donné.
        </p>
      </div>
    );
  const err = (f: string) =>
    state.status === "error" && state.field === f ? state.message : undefined;
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <Input
        label="Ton nom"
        name="name"
        autoComplete="name"
        required
        error={err("name")}
      />
      <Input
        label="Ton e-mail ou ton numéro"
        name="contact"
        autoComplete="email"
        hint="Pour te répondre. Il n’est utilisé pour rien d’autre."
        required
        error={err("contact")}
      />
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="contact-topic"
          className="text-sm font-semibold text-navy"
        >
          Sujet
        </label>
        <select
          id="contact-topic"
          name="topic"
          defaultValue={defaultTopic ?? "autre"}
          className="min-h-12 rounded-field border border-line bg-white px-4 text-base text-navy focus:border-navy focus:ring-4 focus:ring-navy/10 focus:outline-none"
        >
          {CONTACT_TOPICS.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="contact-message"
          className="text-sm font-semibold text-navy"
        >
          Ton message
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={6}
          maxLength={4000}
          aria-invalid={err("message") ? true : undefined}
          aria-describedby={
            err("message") ? "contact-message-error" : undefined
          }
          className="rounded-field border border-line bg-white px-4 py-3 text-base text-navy focus:border-navy focus:ring-4 focus:ring-navy/10 focus:outline-none"
        />
        {err("message") ? (
          <p id="contact-message-error" className="text-sm text-danger">
            {err("message")}
          </p>
        ) : null}
      </div>
      {/* Robots fill every field: people never see this one. */}
      <div aria-hidden="true" className="hidden">
        <label htmlFor="contact-website">Site web</label>
        <input
          id="contact-website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>
      {state.status === "error" && !state.field ? (
        <p role="alert" className="text-base text-danger">
          {state.message}
        </p>
      ) : null}
      <SubmitButton pendingLabel="Envoi…">Envoyer mon message</SubmitButton>
    </form>
  );
}
