const MAX_INPUT_CHARS = 120_000;

function decodeBufferToText(buffer: ArrayBuffer) {
  return new TextDecoder("utf-8", { fatal: false }).decode(buffer);
}

export function normalizeResumeText(text: string) {
  return text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function validateInputSize(text: string) {
  if (!text.trim()) {
    throw new Error("Resume text is empty after extraction.");
  }
  if (text.length > MAX_INPUT_CHARS) {
    throw new Error(
      `Resume is too large (${text.length} chars). Keep it under ${MAX_INPUT_CHARS} chars.`,
    );
  }
}

async function parseTxtFile(file: File) {
  const buffer = await file.arrayBuffer();
  return decodeBufferToText(buffer);
}

async function parsePdfFile(): Promise<string> {
  throw new Error(
    "PDF parsing is scaffolded but not implemented yet. Paste text or upload TXT for now.",
  );
}

async function parseDocxFile(): Promise<string> {
  throw new Error(
    "DOCX parsing is scaffolded but not implemented yet. Paste text or upload TXT for now.",
  );
}

export async function extractTextFromFile(file: File) {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".txt")) {
    return parseTxtFile(file);
  }
  if (lower.endsWith(".pdf")) {
    return parsePdfFile();
  }
  if (lower.endsWith(".docx")) {
    return parseDocxFile();
  }
  throw new Error("Unsupported file format. Allowed: PDF, DOCX, TXT.");
}
