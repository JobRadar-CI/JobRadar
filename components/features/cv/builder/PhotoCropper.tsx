"use client";

import { ImagePlus, ZoomIn } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { saveAvatarAction } from "@/lib/profile/actions";
import { cropBox, CROP_OUTPUT } from "@/lib/cv/crop";
import { detectFace, frameFace } from "@/lib/cv/face";
import { Sheet } from "./Sheet";

const VIEW = 260; // on-screen crop square, CSS px

/**
 * Photo for the CV (M3): pick a picture, move it with a finger, zoom, and the square
 * crop is sent as the profile photo (same photo as the profile page). The picture is
 * cropped and shrunk in the browser, so a phone photo of several MB costs a few dozen KB.
 */
export function PhotoCropper({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: (url: string) => void;
}) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [error, setError] = useState<string | null>(null);
  const [framing, setFraming] = useState<"search" | "found" | "none">("none");
  const [pending, startTransition] = useTransition();
  const dragStart = useRef<{
    x: number;
    y: number;
    ox: number;
    oy: number;
  } | null>(null);
  const url = useRef<string | null>(null);
  // Set as soon as the user moves or zooms: the detector must not undo that.
  const touched = useRef(false);

  useEffect(
    () => () => {
      if (url.current) URL.revokeObjectURL(url.current);
    },
    [],
  );

  const pick = (file: File | undefined) => {
    setError(null);
    if (!file) return;
    if (!/^image\/(jpeg|png)$/.test(file.type)) {
      setError("Choisis une photo JPG ou PNG.");
      return;
    }
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setImage(img);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      touched.current = false;
      setFraming("search");
      // Leave one frame for the picture to show before the detector works.
      window.setTimeout(async () => {
        const face = await detectFace(img);
        // Another picture was picked in the meantime.
        if (img.src !== url.current) return;
        if (!face || touched.current) return setFraming("none");
        const framed = frameFace(
          img.naturalWidth,
          img.naturalHeight,
          face,
          VIEW,
        );
        setZoom(framed.zoom);
        setOffset(framed.offset);
        setFraming("found");
      }, 50);
    };
    img.onerror = () => setError("Cette photo ne peut pas être lue.");
    img.src = url.current;
  };

  const box = image
    ? cropBox(image.naturalWidth, image.naturalHeight, zoom, offset, VIEW)
    : null;

  const save = () => {
    if (!image || !box) return;
    const canvas = document.createElement("canvas");
    canvas.width = CROP_OUTPUT;
    canvas.height = CROP_OUTPUT;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, CROP_OUTPUT, CROP_OUTPUT);
    ctx.drawImage(
      image,
      box.sx,
      box.sy,
      box.size,
      box.size,
      0,
      0,
      CROP_OUTPUT,
      CROP_OUTPUT,
    );
    canvas.toBlob(
      (blob) => {
        if (!blob) return setError("Recadrage impossible. Réessaie.");
        const preview = URL.createObjectURL(blob);
        const form = new FormData();
        form.set(
          "photo",
          new File([blob], "photo.jpg", { type: "image/jpeg" }),
        );
        startTransition(async () => {
          const result = await saveAvatarAction({ status: "idle" }, form);
          if (result.status === "saved") {
            onSaved(preview);
            onClose();
          } else setError(result.message ?? "Envoi impossible. Réessaie.");
        });
      },
      "image/jpeg",
      0.88,
    );
  };

  // Displayed size of the picture inside the square.
  const scale = box ? VIEW / box.size : 1;

  return (
    <Sheet
      open={open}
      title="Ma photo"
      onClose={onClose}
      footer={
        <button
          type="button"
          disabled={!image || pending}
          onClick={save}
          className={buttonClasses("primary", "md", "w-full")}
        >
          {pending ? "Envoi…" : "Utiliser cette photo"}
        </button>
      }
    >
      <p className="text-muted">
        Une photo nette, de face, sur un fond simple. Glisse la photo pour la
        centrer.
      </p>
      <label
        className={buttonClasses("secondary", "md", "w-full cursor-pointer")}
      >
        <ImagePlus aria-hidden="true" size={20} />
        {image ? "Choisir une autre photo" : "Choisir une photo"}
        <input
          type="file"
          accept="image/jpeg,image/png"
          className="sr-only"
          onChange={(e) => pick(e.target.files?.[0])}
        />
      </label>
      {image && box ? (
        <>
          <p role="status" className="text-center text-muted">
            {framing === "search"
              ? "Recherche du visage…"
              : framing === "found"
                ? "Visage centré automatiquement. Tu peux ajuster."
                : "Glisse et zoome pour cadrer ton visage."}
          </p>
          <div
            className="relative mx-auto touch-none overflow-hidden rounded-[14px] bg-bg"
            style={{ width: VIEW, height: VIEW }}
            onPointerDown={(e) => {
              touched.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              dragStart.current = {
                x: e.clientX,
                y: e.clientY,
                ox: offset.x,
                oy: offset.y,
              };
            }}
            onPointerMove={(e) => {
              const d = dragStart.current;
              if (!d) return;
              setOffset({
                x: d.ox + (e.clientX - d.x),
                y: d.oy + (e.clientY - d.y),
              });
            }}
            onPointerUp={() => {
              dragStart.current = null;
              // Keep the stored offset inside the picture.
              setOffset(box.offset);
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the picked file */}
            <img
              src={image.src}
              alt="Aperçu de la photo à recadrer"
              draggable={false}
              className="absolute max-w-none select-none"
              style={{
                width: image.naturalWidth * scale,
                height: image.naturalHeight * scale,
                left: -box.sx * scale,
                top: -box.sy * scale,
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_999px_rgba(8,29,53,0.35)]"
            />
          </div>
          <label className="flex items-center gap-3">
            <ZoomIn aria-hidden="true" size={20} className="text-muted" />
            <span className="sr-only">Zoom</span>
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => {
                touched.current = true;
                setZoom(Number(e.target.value));
              }}
              className="h-11 flex-1 accent-[#081D35]"
            />
          </label>
        </>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="rounded-[14px] bg-danger-50 px-4 py-3 text-[#b3262b]"
        >
          {error}
        </p>
      ) : null}
    </Sheet>
  );
}
