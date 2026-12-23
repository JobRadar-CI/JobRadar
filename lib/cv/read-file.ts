import type { CvFileKind } from "./file-type";

export type ReadResult = { text: string; pages: number | null };

/** Extracts the selectable text of a PDF or Word CV. Photos are read by the AI (vision). */
export async function readCvText(
  kind: CvFileKind,
  bytes: Uint8Array,
): Promise<ReadResult> {
  if (kind === "pdf") {
    // The worker module first: it carries the PDF worker and the canvas pieces that a
    // serverless deployment does not ship on its own (pdf-parse troubleshooting).
    const { CanvasFactory, getData } = await import("pdf-parse/worker");
    const { PDFParse } = await import("pdf-parse");
    PDFParse.setWorker(getData());
    // A copy: the worker takes ownership of the buffer it receives.
    const parser = new PDFParse({ data: bytes.slice(), CanvasFactory });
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
