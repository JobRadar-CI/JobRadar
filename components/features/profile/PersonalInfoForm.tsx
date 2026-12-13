"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { Avatar } from "@/components/features/profile/Avatar";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { keepValues } from "@/lib/ui/keep-form";
import {
  removeAvatarAction,
  saveAvatarAction,
  savePersonalInfoAction,
  type FormState,
} from "@/lib/profile/actions";

/** "+2250708123456" → "07 08 12 34 56" for the input. */
export function displayPhone(e164: string | null): string {
  if (!e164) return "";
  const local = e164.startsWith("+225") ? e164.slice(4) : e164;
  return local.replace(/(\d{2})(?=\d)/g, "$1 ").trim();
}

export function PersonalInfoForm({
  fullName,
  phone,
  email,
  city,
}: {
  fullName: string;
  phone: string | null;
  email: string | null;
  city: string;
}) {
  const toast = useToast();
  const [state, action, pending] = useActionState<FormState, FormData>(
    savePersonalInfoAction,
    { status: "idle" },
  );
  const errors = state.status === "error" ? (state.errors ?? {}) : {};
  useEffect(() => {
    if (state.status === "saved") toast(state.message ?? "Enregistré");
  }, [state, toast]);

  return (
    <form
      onSubmit={keepValues(action)}
      className="flex flex-col gap-4"
      noValidate
    >
      <Input
        name="fullName"
        label="Nom complet"
        defaultValue={fullName}
        autoComplete="name"
        required
        error={errors.fullName}
      />
      <Input
        name="phone"
        label="Téléphone"
        type="tel"
        inputMode="tel"
        defaultValue={displayPhone(phone)}
        placeholder="07 08 12 34 56"
        autoComplete="tel-national"
        hint="10 chiffres, numéro de Côte d’Ivoire. Les recruteurs pourront te joindre."
        error={errors.phone}
      />
      <Input
        name="email"
        label="E-mail"
        value={email ?? "—"}
        readOnly
        aria-readonly="true"
        hint="C’est ton identifiant de connexion : il ne se change pas ici."
        className="opacity-80"
      />
      <Input
        name="city"
        label="Ville ou commune"
        defaultValue={city}
        placeholder="Ex. Abidjan · Yopougon"
        autoComplete="address-level2"
        error={errors.city}
      />
      {state.status === "error" && state.message ? (
        <p role="alert" className="text-sm font-semibold text-[#b3262b]">
          {state.message}
        </p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Enregistrement…" : "Enregistrer mes informations"}
      </Button>
    </form>
  );
}

/** Resizes the chosen photo to 400 px (JPEG) so it costs little data to send. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = 400;
  const scale = Math.min(1, side / Math.min(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(w, h);
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  // Centre crop to a square.
  ctx.drawImage(bitmap, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  bitmap.close();
  return new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b ?? file), "image/jpeg", 0.85),
  );
}

export function AvatarPicker({
  name,
  url,
}: {
  name: string;
  url: string | null;
}) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [state, setState] = useState<FormState>({ status: "idle" });
  const [busy, setBusy] = useState(false);

  async function upload(file: File) {
    setBusy(true);
    try {
      const blob = await shrink(file);
      setPreview(URL.createObjectURL(blob));
      const form = new FormData();
      form.set("photo", new File([blob], "photo.jpg", { type: "image/jpeg" }));
      const result = await saveAvatarAction({ status: "idle" }, form);
      setState(result);
      if (result.status === "saved")
        toast(result.message ?? "Photo enregistrée");
      else setPreview(null);
    } catch {
      setState({
        status: "error",
        message: "Cette image ne peut pas être lue. Essaie une autre photo.",
      });
      setPreview(null);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    const result = await removeAvatarAction();
    setState(result);
    if (result.status === "saved") {
      setPreview(null);
      toast(result.message ?? "Photo retirée");
    }
    setBusy(false);
  }

  return (
    <div className="flex items-center gap-4">
      <Avatar name={name} url={preview ?? url} size={72} />
      <div className="flex flex-col items-start gap-1">
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png"
          className="sr-only"
          aria-label="Choisir une photo"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void upload(file);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => input.current?.click()}
          className="inline-flex min-h-11 items-center gap-2 font-semibold text-blue disabled:opacity-60"
        >
          <Camera aria-hidden="true" size={18} />
          {busy
            ? "Envoi…"
            : url || preview
              ? "Changer la photo"
              : "Ajouter une photo"}
        </button>
        {(url || preview) && !busy ? (
          <button
            type="button"
            onClick={remove}
            className="min-h-11 text-sm font-semibold text-muted underline"
          >
            Retirer la photo
          </button>
        ) : null}
        <p className="text-sm text-muted">
          Facultatif. Visible par toi seulement pour l’instant.
        </p>
        {state.status === "error" ? (
          <p role="alert" className="text-sm font-semibold text-[#b3262b]">
            {state.message}
          </p>
        ) : null}
      </div>
    </div>
  );
}
