"use client";

import { useActionState, useRef } from "react";
import { ImagePlus } from "lucide-react";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { uploadLogo, type RecruiterFormState } from "@/lib/recruiters/actions";
import { CompanyLogo } from "./CompanyLogo";
import { FormMessage } from "./fields";

export function LogoForm({
  name,
  logoUrl,
}: {
  name: string;
  logoUrl: string | null;
}) {
  const [state, action] = useActionState<RecruiterFormState, FormData>(
    uploadLogo,
    { status: "idle" },
  );
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={action} className="flex flex-col gap-3">
      <div className="flex items-center gap-4">
        <CompanyLogo name={name} url={logoUrl} size={72} />
        <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full border-2 border-navy bg-white px-5 font-bold text-navy hover:bg-bg focus-within:ring-4 focus-within:ring-navy/10">
          <ImagePlus aria-hidden="true" className="size-5" />
          {logoUrl ? "Changer le logo" : "Ajouter un logo"}
          <input
            type="file"
            name="logo"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={() => form.current?.requestSubmit()}
          />
        </label>
      </div>
      <p className="text-sm text-muted">
        PNG, JPEG ou WebP, 1 Mo au plus. Carré de préférence.
      </p>
      <noscript>
        <SubmitButton pendingLabel="Envoi…">Envoyer</SubmitButton>
      </noscript>
      <FormMessage state={state} />
    </form>
  );
}
