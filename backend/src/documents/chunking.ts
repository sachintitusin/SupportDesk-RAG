const CHUNK_SIZE = 1000;

export function chunkText(text: string): string[] {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) {
    return [];
  }

  const chunks: string[] = [];
  for (let offset = 0; offset < normalized.length; offset += CHUNK_SIZE) {
    const piece = normalized.slice(offset, offset + CHUNK_SIZE).trim();
    if (piece) {
      chunks.push(piece);
    }
  }
  return chunks;
}
