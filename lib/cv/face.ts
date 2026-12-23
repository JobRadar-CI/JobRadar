import { cropBox } from "./crop";

/** A detected face, in the picture's own pixels. */
export type Face = { x: number; y: number; width: number; height: number };

/** Side of the square around a face, in face widths: head and shoulders. */
const FRAME_PER_FACE = 2.2;
const MAX_ZOOM = 3; // same as the zoom slider
const DETECTION_SIZE = 480; // longest side given to the detector

/** Zoom and offset of the cropper that put the face in the middle of the square. */
export function frameFace(
  width: number,
  height: number,
  face: Face,
  view: number,
) {
  const short = Math.min(width, height);
  const zoom = Math.min(
    MAX_ZOOM,
    Math.max(1, short / (face.width * FRAME_PER_FACE)),
  );
  const size = short / zoom;
  const pxPerScreen = size / view;
  // Eyes a little above the middle: the face sits slightly high in the square.
  const sx = face.x + face.width / 2 - size / 2;
  const sy = face.y + face.height / 2 - size * 0.45;
  const offset = {
    x: ((width - size) / 2 - sx) / pxPerScreen,
    y: ((height - size) / 2 - sy) / pxPerScreen,
  };
  return { zoom, offset: cropBox(width, height, zoom, offset, view).offset };
}

/**
 * Finds the main face of a picture, in the browser: the picture is not sent anywhere.
 * The detector (about 200 KB) is only downloaded when a photo is picked. Returns null
 * when no face is found or the detector cannot run: the user then frames by hand.
 */
export async function detectFace(
  image: HTMLImageElement,
): Promise<Face | null> {
  try {
    await import("tracking/build/tracking-min.js");
    await import("tracking/build/data/face-min.js");
    const tracking = (window as unknown as { tracking?: Tracking }).tracking;
    if (!tracking) return null;

    const ratio = Math.min(
      1,
      DETECTION_SIZE / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * ratio);
    canvas.height = Math.round(image.naturalHeight * ratio);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);

    const found = tracking.ViolaJones.detect(
      data,
      canvas.width,
      canvas.height,
      1,
      1.25,
      1.5,
      0.1,
      tracking.ViolaJones.classifiers.face!,
    );
    const main = found.sort((a, b) => b.width - a.width)[0];
    return main
      ? {
          x: main.x / ratio,
          y: main.y / ratio,
          width: main.width / ratio,
          height: main.height / ratio,
        }
      : null;
  } catch {
    return null;
  }
}

type Tracking = {
  ViolaJones: {
    classifiers: Record<string, Float64Array>;
    detect(
      pixels: Uint8ClampedArray,
      width: number,
      height: number,
      initialScale: number,
      scaleFactor: number,
      stepSize: number,
      edgesDensity: number,
      classifier: Float64Array,
    ): Face[];
  };
};
