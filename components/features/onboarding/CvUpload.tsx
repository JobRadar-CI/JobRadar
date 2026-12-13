"use client";

import { Camera, FileText, Paperclip, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent } from "react";
import { RadarMark } from "@/components/ui/Logo";
import { cn } from "@/lib/ui/cn";

const MAX_BYTES = 5 * 1024 * 1024;
const DOC_ACCEPT =
  ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

type Status =
  | { step: "idle" }
  | { step: "uploading"; name: string; percent: number }
  | { step: "analysing"; name: string }
  | { step: "error"; message: string };

function send(file: File, consent: boolean, onProgress: (p: number) => void) {
  return new Promise<{ id?: string; error?: string; status?: number }>(
    (resolve) => {
      const xhr = new XMLHttpRequest();
      const body = new FormData();
      body.append("file", file);
      if (consent) body.append("consent", "on");
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable)
          onProgress(Math.round((e.loaded / e.total) * 100));
      };
      xhr.onload = () => {
        try {
          resolve({ ...JSON.parse(xhr.responseText), status: xhr.status });
        } catch {
          resolve({ error: "Réponse inattendue du serveur. Réessaie." });
        }
      };
      xhr.onerror = () =>
        resolve({ error: "Connexion perdue. Vérifie ton réseau et réessaie." });
      xhr.open("POST", "/api/cv");
      xhr.send(body);
    },
  );
}

/** CV upload (maquette 3): file, photo or WhatsApp document, with real upload progress. */
export function CvUpload({ needsConsent }: { needsConsent: boolean }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>({ step: "idle" });
  const [consent, setConsent] = useState(!needsConsent);
  const docInput = useRef<HTMLInputElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const anyInput = useRef<HTMLInputElement>(null);
  const busy = status.step === "uploading" || status.step === "analysing";

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!consent) {
      setStatus({
        step: "error",
        message: "Coche d’abord la case pour accepter l’analyse de ton CV.",
      });
      return;
    }
    if (file.size > MAX_BYTES) {
      setStatus({
        step: "error",
        message: "Ce fichier dépasse 5 Mo. Essaie une version plus légère.",
      });
      return;
    }
    setStatus({ step: "uploading", name: file.name, percent: 0 });
    const result = await send(file, needsConsent, (percent) =>
      setStatus(
        percent >= 100
          ? { step: "analysing", name: file.name }
          : { step: "uploading", name: file.name, percent },
      ),
    );
    if (result.id) {
      setStatus({ step: "analysing", name: file.name });
      router.push("/onboarding/analyse");
    } else {
      setStatus({
        step: "error",
        message: result.error ?? "L’envoi a échoué. Réessaie.",
      });
      // Free redone CV already used: open the upgrade sheet (M1).
      if (result.status === 402) router.replace("/onboarding/cv?limite=cv");
    }
  }

  const pick = (input: React.RefObject<HTMLInputElement | null>) => {
    if (!busy) input.current?.click();
  };

  return (
    <div className="flex flex-col gap-4">
      <input
        ref={docInput}
        type="file"
        accept={DOC_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        onChange={onFile}
        aria-hidden="true"
      />
      <input
        ref={photoInput}
        type="file"
        accept="image/jpeg,image/png"
        capture="environment"
        className="sr-only"
        tabIndex={-1}
        onChange={onFile}
        aria-hidden="true"
      />
      <input
        ref={anyInput}
        type="file"
        accept={`${DOC_ACCEPT},image/jpeg,image/png`}
        className="sr-only"
        tabIndex={-1}
        onChange={onFile}
        aria-hidden="true"
      />

      <button
        type="button"
        onClick={() => pick(docInput)}
        disabled={busy}
        className="flex flex-col items-center gap-3 rounded-card border-2 border-dashed border-mint bg-white px-4 py-8 text-center transition-transform duration-150 ease-soft active:scale-[0.98] disabled:opacity-60"
      >
        <span className="grid size-14 place-items-center rounded-2xl bg-mint-100 text-navy">
          <Upload aria-hidden="true" size={26} />
        </span>
        <span className="font-display text-xl font-bold text-navy">
          Choisir un fichier
        </span>
        <span className="text-sm text-muted">PDF ou Word · 5 Mo maximum</span>
      </button>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => pick(photoInput)}
          disabled={busy}
          className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full border-2 border-navy bg-white px-2 text-[15px] font-bold whitespace-nowrap text-navy active:scale-[0.97] disabled:opacity-60"
        >
          <Camera aria-hidden="true" size={17} /> Photo du CV
        </button>
        <button
          type="button"
          onClick={() => pick(anyInput)}
          disabled={busy}
          className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full border-2 border-navy bg-white px-2 text-[15px] font-bold whitespace-nowrap text-navy active:scale-[0.97] disabled:opacity-60"
        >
          <Paperclip aria-hidden="true" size={17} /> Depuis WhatsApp
        </button>
      </div>
      <p className="text-sm text-muted">
        Depuis WhatsApp : choisis le CV dans le dossier « WhatsApp Documents »
        de ton téléphone.
      </p>

      {needsConsent ? (
        <label className="flex min-h-11 items-start gap-3 text-sm text-navy">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-navy"
          />
          <span>
            J’accepte que Radar analyse mon CV pour me proposer des offres.
          </span>
        </label>
      ) : null}

      {status.step === "uploading" || status.step === "analysing" ? (
        <div
          className="flex items-center gap-3 rounded-card border border-line bg-white p-4"
          role="status"
          aria-live="polite"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-danger text-xs font-bold text-white">
            <FileText aria-hidden="true" size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold text-navy">{status.name}</p>
            {status.step === "uploading" ? (
              <>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
                  <div
                    className="h-full rounded-full bg-mint transition-[width] duration-200 ease-soft"
                    style={{ width: `${status.percent}%` }}
                  />
                </div>
                <p className="mt-1 text-sm text-muted">
                  Envoi en cours… {status.percent} %
                </p>
              </>
            ) : (
              <p className="mt-1 flex items-center gap-2 text-sm text-muted">
                <RadarMark
                  size={20}
                  className="animate-[spin_2s_linear_infinite] motion-reduce:animate-none"
                />
                Radar lit ton CV…
              </p>
            )}
          </div>
        </div>
      ) : null}

      {status.step === "error" ? (
        <p
          role="alert"
          className={cn(
            "rounded-field bg-danger-50 px-4 py-3 text-sm font-semibold text-[#b3262b]",
          )}
        >
          {status.message}
        </p>
      ) : null}
    </div>
  );
}
