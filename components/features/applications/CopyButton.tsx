"use client";

import { Copy } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

/** Copies a draft so the user can paste it where they apply. */
export function CopyButton({
  text,
  label = "Copier",
}: {
  text: string;
  label?: string;
}) {
  const toast = useToast();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast("Texte copié : colle-le dans ton message");
    } catch {
      toast("Copie impossible : sélectionne le texte à la main.", "error");
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      className={buttonClasses("secondary", "compact")}
    >
      <Copy aria-hidden="true" size={16} />
      {label}
    </button>
  );
}
