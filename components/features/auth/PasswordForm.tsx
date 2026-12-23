"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { setPassword, type PasswordState } from "@/lib/auth/password-actions";

export function PasswordForm() {
  const [state, action, pending] = useActionState<PasswordState, FormData>(
    setPassword,
    { status: "idle" },
  );
  return (
    <form action={action} className="flex flex-col gap-4">
      <Input
        name="password"
        type="password"
        label="Nouveau mot de passe"
        hint="Au moins 8 caractères."
        autoComplete="new-password"
        minLength={8}
        required
      />
      <Input
        name="confirm"
        type="password"
        label="Le même, une seconde fois"
        autoComplete="new-password"
        minLength={8}
        required
      />
      {state.message ? (
        <p
          role={state.status === "error" ? "alert" : "status"}
          className={
            state.status === "error"
              ? "text-sm font-semibold text-danger"
              : "text-sm font-semibold text-mint-700"
          }
        >
          {state.message}
        </p>
      ) : null}
      <Button type="submit" block disabled={pending}>
        {pending ? "Enregistrement…" : "Enregistrer le mot de passe"}
      </Button>
    </form>
  );
}
