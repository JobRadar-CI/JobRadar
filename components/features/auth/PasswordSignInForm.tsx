"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/Input";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  signInWithPasswordAction,
  type PasswordSignInState,
} from "@/lib/auth/password";

export function PasswordSignInForm({ next }: { next: string }) {
  const [state, action] = useActionState<PasswordSignInState, FormData>(
    signInWithPasswordAction,
    {},
  );
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <Input
        label="Adresse e-mail"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
      />
      <Input
        label="Mot de passe"
        name="password"
        type="password"
        autoComplete="current-password"
        required
      />
      {state.error ? (
        <p role="alert" className="text-base text-danger">
          {state.error}
        </p>
      ) : null}
      <SubmitButton pendingLabel="Connexion…">Me connecter</SubmitButton>
    </form>
  );
}
