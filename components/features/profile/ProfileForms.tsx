"use client";

import { useActionState, useEffect, useState } from "react";
import {
  deleteAccount,
  updateProfile,
  type ProfileState,
} from "@/lib/auth/actions";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";

export function ProfileForm({
  fullName,
  city,
}: {
  fullName: string;
  city: string;
}) {
  const toast = useToast();
  const [state, action, pending] = useActionState<ProfileState, FormData>(
    updateProfile,
    {
      status: "idle",
    },
  );
  useEffect(() => {
    if (state.status === "saved") toast(state.message ?? "Enregistré");
  }, [state, toast]);

  return (
    <form action={action} className="flex flex-col gap-4">
      <Input
        name="fullName"
        label="Nom complet"
        defaultValue={fullName}
        autoComplete="name"
        required
      />
      <Input
        name="city"
        label="Ville"
        defaultValue={city}
        placeholder="Abidjan"
        autoComplete="address-level2"
      />
      {state.status === "error" ? (
        <p role="alert" className="text-sm font-semibold text-[#b3262b]">
          {state.message}
        </p>
      ) : null}
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? "Enregistrement…" : "Enregistrer"}
      </Button>
    </form>
  );
}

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
