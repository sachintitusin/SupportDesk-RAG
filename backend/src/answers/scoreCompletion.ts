import { formatVectorLiteral } from "../llm/vectorLiteral.js";
import { prisma } from "../prisma.js";

// Fill cosine similarity for the given chunk IDs only. Do not search the whole corpus.
export async function completeCosineScores(
  chunkIds: string[],
  queryEmbedding: number[],
): Promise<Map<string, number | null>> {
  const scores = new Map<string, number | null>();
  for (const chunkId of chunkIds) {
    scores.set(chunkId, null);
  }

  if (chunkIds.length === 0) {
    return scores;
  }

  const rows = await prisma.$queryRawUnsafe<
    Array<{ chunkId: string; similarity: number }>
  >(
    `
    SELECT
      c.id AS "chunkId",
      (1 - (c.embedding <=> $1::vector)) AS similarity
    FROM "DocumentChunk" c
    INNER JOIN "Document" d ON d.id = c."documentId"
    WHERE d.status = 'READY'
      AND c.embedding IS NOT NULL
      AND c.id = ANY($2::text[])
    `,
    formatVectorLiteral(queryEmbedding),
    chunkIds,
  );

  for (const row of rows) {
    if (scores.has(row.chunkId)) {
      scores.set(row.chunkId, Number(row.similarity));
    }
  }

  return scores;
}
