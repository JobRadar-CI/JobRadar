/** Accepted CV files (CLAUDE.md §11), recognised by their content, not their name. */

export const MAX_CV_BYTES = 5 * 1024 * 1024;

export type CvFileKind = "pdf" | "docx" | "jpeg" | "png";

export const CV_MIME: Record<CvFileKind, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  jpeg: "image/jpeg",
  png: "image/png",
};

export const CV_EXTENSION: Record<CvFileKind, string> = {
  pdf: "pdf",
  docx: "docx",
  jpeg: "jpg",
  png: "png",
};

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  signature.every((b, i) => bytes[offset + i] === b);

function includesAscii(bytes: Uint8Array, text: string): boolean {
  const needle = Array.from(text, (c) => c.charCodeAt(0));
  outer: for (let i = 0; i <= bytes.length - needle.length; i++) {
    for (let j = 0; j < needle.length; j++)
      if (bytes[i + j] !== needle[j]) continue outer;
    return true;
  }
  return false;
}

/** Returns the real file type from its first bytes, or null if it is not an accepted CV file. */
export function sniffCvFile(bytes: Uint8Array): CvFileKind | null {
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "pdf"; // %PDF-
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return "png";
  // DOCX is a ZIP archive whose entries include word/document.xml.
  if (
    startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]) &&
    includesAscii(bytes, "word/")
  )
    return "docx";
  return null;
}
