import path from "node:path";
import { PDFParse } from "pdf-parse";

export class ExtractionError extends Error {
  constructor(message: string) {
    super(message);
  }
}

export function extensionOf(filename: string): string {
  return path.extname(filename).toLowerCase();
}

export async function extractText(
  filename: string,
  buffer: Buffer,
): Promise<string> {
  const ext = extensionOf(filename);

  if (ext === ".txt" || ext === ".md") {
    return buffer.toString("utf8");
  }

  if (ext === ".pdf") {
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    try {
      const result = await parser.getText();
      return result.text ?? "";
    } catch {
      throw new ExtractionError("Unable to extract PDF text");
    } finally {
      await parser.destroy();
    }
  }

  throw new ExtractionError("Unsupported file type");
}
