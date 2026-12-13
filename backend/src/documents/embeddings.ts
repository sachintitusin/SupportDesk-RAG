import { formatVectorLiteral } from "../llm/vectorLiteral.js";
import { getLlmClient } from "../llm/llmRegistry.js";
import { prisma } from "../prisma.js";

// Prisma has no first-class vector field writes, so we store embeddings with raw SQL.
export async function embedAndStoreChunks(
  chunkRows: Array<{ id: string; content: string }>,
): Promise<void> {
  if (chunkRows.length === 0) {
    return;
  }

  const vectors = await getLlmClient().embed(chunkRows.map((chunk) => chunk.content));
  if (vectors.length !== chunkRows.length) {
    throw new Error("Embedding count mismatch");
  }

  for (let i = 0; i < chunkRows.length; i += 1) {
    const chunk = chunkRows[i]!;
    const vector = vectors[i]!;
    await prisma.$executeRawUnsafe(
      `UPDATE "DocumentChunk" SET embedding = $1::vector WHERE id = $2`,
      formatVectorLiteral(vector),
      chunk.id,
    );
  }
}
