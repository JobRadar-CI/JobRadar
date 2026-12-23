"use client";

import Link from "next/link";
import { MailCheck } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import {
  requestCode,
  verifyPhoneCode,
  type AuthState,
} from "@/lib/auth/actions";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { OtpInput } from "@/components/ui/OtpInput";
import { Stepper } from "@/components/ui/Stepper";
import { cn } from "@/lib/ui/cn";

const RESEND_SECONDS = 60;
/** Each page's own default destination: not carried over to the other page. */
const DEFAULT_NEXT = ["/accueil", "/onboarding/cv"];

function useCountdown(sentAt: number | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!sentAt) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [sentAt]);
  if (!sentAt) return 0;
  return Math.max(0, RESEND_SECONDS - Math.floor((now - sentAt) / 1000));
}

function formatSeconds(total: number) {
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function ErrorText({ state }: { state: AuthState }) {
  if (state.status !== "error") return null;
  return (
    <p
      role="alert"
      className="rounded-field bg-danger-50 px-4 py-3 text-sm font-semibold text-[#b3262b]"
    >
      {state.message}
    </p>
  );
}

/**
 * Sign-up / sign-in form (maquette 2). Phone (code) when an SMS provider is configured,
 * e-mail (link) otherwise or on request.
 */
export function AuthForm({
  mode,
  phoneEnabled,
  next,
  initialError,
  audience = "candidate",
}: {
  mode: "signup" | "login";
  /** Recruiters (M4) accept the terms; they have no CV for Radar to analyse. */
  audience?: "candidate" | "recruiter";
  phoneEnabled: boolean;
  next: string;
  initialError?: string;
}) {
  const [channel, setChannel] = useState<"phone" | "email">(
    phoneEnabled ? "phone" : "email",
  );
  const [state, sendAction, sending] = useActionState<AuthState, FormData>(
    requestCode,
    initialError
      ? { status: "error", message: initialError }
      : { status: "idle" },
  );
  const [verifyState, verifyAction, verifying] = useActionState<
    AuthState,
    FormData
  >(verifyPhoneCode, { status: "idle" });
  const [code, setCode] = useState("");
  // Controlled fields: React resets uncontrolled inputs after a form action.
  const [fullName, setFullName] = useState("");
  const [contact, setContact] = useState("");
  const [consent, setConsent] = useState(false);
  const sent = state.status === "sent" ? state : null;
  const remaining = useCountdown(sent?.sentAt ?? null);
  const signup = mode === "signup";
  const recruiter = audience === "recruiter";
  const fieldError = (field: string) =>
    state.status === "error" && state.field === field
      ? state.message
      : undefined;
  const generalError =
    state.status === "error" && (!state.field || state.field === "consent");

  const title =
    channel === "phone"
      ? sent
        ? "Vérifie ton numéro"
        : signup
          ? "Ton numéro"
          : "Content de te revoir"
      : sent
        ? "Vérifie ta boîte mail"
        : signup
          ? "Crée ton compte"
          : "Content de te revoir";

  return (
    <div className="flex flex-1 flex-col gap-5 px-4 pt-5 pb-6">
      {signup && !recruiter ? <Stepper total={4} current={1} /> : null}
      <div>
        <h2 className="font-display text-[26px] leading-tight font-extrabold text-navy">
          {title}
        </h2>
        <p className="mt-1 text-muted">
          {channel === "phone"
            ? "On t’envoie un code par WhatsApp ou SMS. Pas de mot de passe à retenir."
            : "On t’envoie un lien de connexion par e-mail. Pas de mot de passe à retenir."}
        </p>
      </div>

      {sent && sent.channel === "email" ? (
        <Card tone="tip" className="flex gap-3" role="status">
          <MailCheck
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-mint-700"
          />
          <p>
            Lien envoyé à <strong>{sent.destination}</strong>. Ouvre l’e-mail
            sur ce téléphone et touche le lien pour continuer.
          </p>
        </Card>
      ) : null}

      {sent && sent.channel === "phone" ? (
        <form action={verifyAction} className="flex flex-1 flex-col gap-4">
          <input type="hidden" name="phone" value={sent.destination} />
          <input type="hidden" name="token" value={code} />
          <input type="hidden" name="next" value={next} />
          <OtpInput
            value={code}
            onChange={setCode}
            label="Code reçu sur WhatsApp ou SMS"
          />
          <ErrorText state={verifyState} />
          <div className="mt-auto">
            <Button
              type="submit"
              block
              disabled={code.length !== 6 || verifying}
            >
              {verifying ? "Vérification…" : "Valider le code"}
            </Button>
          </div>
        </form>
      ) : null}

      <form
        action={sendAction}
        className={cn("flex flex-col gap-4", !sent && "flex-1")}
        noValidate
      >
        <input type="hidden" name="mode" value={mode} />
        <input type="hidden" name="audience" value={audience} />
        <input type="hidden" name="channel" value={channel} />
        <input type="hidden" name="next" value={next} />
        {sent ? (
          <>
            <input type="hidden" name="contact" value={sent.destination} />
            {signup ? (
              <>
                <input type="hidden" name="fullName" value={fullName} />
                <input type="hidden" name="consent" value="on" />
              </>
            ) : null}
            <p className="text-sm text-muted">
              {remaining > 0 ? (
                <>Renvoyer dans {formatSeconds(remaining)}</>
              ) : (
                <button
                  type="submit"
                  disabled={sending}
                  className="min-h-11 font-bold text-navy underline underline-offset-4"
                >
                  Renvoyer {channel === "phone" ? "le code" : "le lien"}
                </button>
              )}
            </p>
          </>
        ) : (
          <>
            {signup ? (
              <Input
                name="fullName"
                label="Ton nom complet"
                placeholder="Prénom et nom"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                error={fieldError("fullName")}
                required
              />
            ) : null}
            {channel === "phone" ? (
              <Input
                name="contact"
                label="Numéro de téléphone"
                placeholder="07 08 12 34 56"
                inputMode="tel"
                autoComplete="tel-national"
                hint="Numéro ivoirien (+225), 10 chiffres."
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                error={fieldError("contact")}
                required
              />
            ) : (
              <Input
                name="contact"
                type="email"
                label="Adresse e-mail"
                placeholder="ton adresse e-mail"
                autoComplete="email"
                inputMode="email"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                error={fieldError("contact")}
                required
              />
            )}
            {signup ? (
              <label className="flex min-h-11 items-start gap-3 text-sm text-navy">
                <input
                  type="checkbox"
                  name="consent"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  required
                  className="mt-0.5 size-5 shrink-0 accent-navy"
                />
                <span>
                  {recruiter
                    ? "J’accepte les conditions d’utilisation de l’espace recruteur."
                    : "J’accepte que Radar analyse mon CV pour me proposer des offres."}{" "}
                  <Link
                    href="/confidentialite"
                    className="underline underline-offset-2"
                  >
                    Confidentialité
                  </Link>{" "}
                  ·{" "}
                  <Link href="/cgu" className="underline underline-offset-2">
                    Conditions
                  </Link>
                </span>
              </label>
            ) : null}
            {generalError ? <ErrorText state={state} /> : null}
            <div className="mt-auto flex flex-col gap-3">
              <Button type="submit" block disabled={sending}>
                {sending
                  ? "Envoi…"
                  : channel === "phone"
                    ? "Recevoir mon code"
                    : "Recevoir mon lien"}
              </Button>
              {phoneEnabled ? (
                <button
                  type="button"
                  onClick={() => {
                    setContact("");
                    setChannel(channel === "phone" ? "email" : "phone");
                  }}
                  className="min-h-11 text-sm text-muted"
                >
                  ou continuer avec{" "}
                  <strong className="text-navy">
                    {channel === "phone" ? "e-mail" : "mon numéro"}
                  </strong>
                </button>
              ) : null}
              <p className="text-center text-sm text-muted">
                {signup ? "Déjà un compte ? " : "Pas encore de compte ? "}
                <Link
                  href={`${signup ? "/connexion" : "/inscription"}${DEFAULT_NEXT.includes(next) ? "" : `?next=${encodeURIComponent(next)}`}`}
                  className="inline-flex min-h-11 items-center font-bold text-navy underline underline-offset-4"
                >
                  {signup ? "Me connecter" : "Créer mon compte"}
                </Link>
              </p>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
