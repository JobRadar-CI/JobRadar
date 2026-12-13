import type { CvFileKind } from "./file-type";

export type ReadResult = { text: string; pages: number | null };

/** Extracts the selectable text of a PDF or Word CV. Photos are read by the AI (vision). */
export async function readCvText(
  kind: CvFileKind,
  bytes: Uint8Array,
): Promise<ReadResult> {
  if (kind === "pdf") {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: bytes });
    try {
      const result = await parser.getText();
      // pdf-parse separates pages with "-- 1 of 2 --" lines: not part of the CV.
      const text = result.text.replace(
        /^\s*--\s*\d+\s+of\s+\d+\s*--\s*$/gm,
        "",
      );
      return { text, pages: result.total ?? null };
    } finally {
      await parser.destroy();
    }
  }
  if (kind === "docx") {
    const mammoth = await import("mammoth");
    const { value } = await mammoth.extractRawText({
      buffer: Buffer.from(bytes),
    });
    return { text: value, pages: null };
  }
  return { text: "", pages: null };
}
