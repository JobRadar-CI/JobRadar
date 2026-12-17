"use client";

import { useActionState, useTransition, useState } from "react";
import { Button } from "@/components/ui/Button";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  startTotpEnrolment,
  verifyTotpCode,
  type MfaState,
} from "@/lib/admin/mfa";

/**
 * Two-step verification for the back-office. With a verified factor: asks the code.
 * Without: shows the QR code to scan in an authenticator app, then asks the code.
 */
export function TotpForm({ factorId }: { factorId: string | null }) {
  const [enrolment, setEnrolment] = useState<MfaState>({ status: "idle" });
  const [starting, startTransition] = useTransition();
  const [state, action] = useActionState<MfaState, FormData>(
    verifyTotpCode,
    enrolment,
  );
  const current = state.status === "idle" ? enrolment : state;
  const enrollingId =
    current.status === "enrolling" || current.status === "error"
      ? current.factorId
      : undefined;
  const id = factorId ?? enrollingId;
  const qr =
    current.status === "enrolling" || current.status === "error"
      ? current.qr
      : undefined;
  const secret =
    current.status === "enrolling" || current.status === "error"
      ? current.secret
      : undefined;

  if (!id)
    return (
      <div className="flex flex-col gap-4">
        <p className="text-base text-navy">
          Le back-office demande une double vérification. Installe une
          application d’authentification (Google Authenticator, Microsoft
          Authenticator, 2FAS…) sur ton téléphone, puis continue.
        </p>
        {current.status === "error" ? (
          <p role="alert" className="text-base text-danger">
            {current.message}
          </p>
        ) : null}
        <Button
          type="button"
          disabled={starting}
          onClick={() =>
            startTransition(async () =>
              setEnrolment(await startTotpEnrolment()),
            )
          }
        >
          {starting ? "Préparation…" : "Activer la double vérification"}
        </Button>
      </div>
    );

  return (
    <form action={action} className="flex flex-col gap-4">
      {qr ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-base text-navy">
            Scanne ce code avec ton application, puis saisis le code à 6
            chiffres qu’elle affiche.
          </p>
          {/* The QR code is an SVG data URL produced by Supabase Auth. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qr}
            alt="QR code de la double vérification JobRadar"
            width={180}
            height={180}
            className="rounded-card border border-line bg-white p-2"
          />
          {secret ? (
            <p className="text-sm text-muted">
              Pas de caméra ? Saisis cette clé dans l’application :{" "}
              <code className="font-mono break-all text-navy">{secret}</code>
            </p>
          ) : null}
        </div>
      ) : (
        <p className="text-base text-navy">
          Saisis le code à 6 chiffres affiché par ton application
          d’authentification.
        </p>
      )}
      <input type="hidden" name="factorId" value={id} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="totp-code" className="text-sm font-semibold text-navy">
          Code à 6 chiffres
        </label>
        <input
          id="totp-code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]{6,7}"
          maxLength={7}
          required
          autoFocus
          className="min-h-12 w-48 rounded-field border border-line bg-white px-4 font-mono text-xl tracking-[0.3em] text-navy focus:border-navy focus:ring-4 focus:ring-navy/10 focus:outline-none"
        />
      </div>
      {state.status === "error" ? (
        <p role="alert" className="text-base text-danger">
          {state.message}
        </p>
      ) : null}
      <SubmitButton pendingLabel="Vérification…">Vérifier</SubmitButton>
    </form>
  );
}
