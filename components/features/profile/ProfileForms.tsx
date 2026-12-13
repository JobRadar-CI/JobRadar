"use client";

import { useActionState, useState } from "react";
import { deleteAccount, type ProfileState } from "@/lib/auth/actions";
import { Button } from "@/components/ui/Button";

export function DeleteAccount() {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState<ProfileState, FormData>(
    async () => deleteAccount(),
    { status: "idle" },
  );

  if (!confirming) {
    return (
      <Button
        variant="ghost"
        className="text-[#b3262b]"
        onClick={() => setConfirming(true)}
      >
        Supprimer mon compte
      </Button>
    );
  }
  return (
    <form
      action={action}
      className="flex flex-col gap-3 rounded-card border border-danger bg-danger-50 p-4"
    >
      <p className="font-bold text-navy">Supprimer ton compte ?</p>
      <p className="text-navy">
        Ton profil, tes CV, tes candidatures et tes messages seront effacés
        définitivement. Cette action ne peut pas être annulée.
      </p>
      {state.status === "error" ? (
        <p role="alert" className="text-sm font-semibold text-[#b3262b]">
          {state.message}
        </p>
      ) : null}
      <Button
        type="submit"
        className="bg-danger hover:bg-[#c93a3f]"
        disabled={pending}
      >
        {pending ? "Suppression…" : "Oui, supprimer définitivement"}
      </Button>
      <Button
        variant="ghost"
        onClick={() => setConfirming(false)}
        disabled={pending}
      >
        Annuler
      </Button>
    </form>
  );
}
