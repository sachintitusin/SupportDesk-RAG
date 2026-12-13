import { formatVectorLiteral } from "../llm/vectorLiteral.js";
import { prisma } from "../prisma.js";
import { config } from "../config.js";

export type RetrievedChunk = {
  chunkId: string;
  chunkIndex: number;
  documentId: string;
  originalFilename: string;
  excerpt: string;
  similarity: number;
};

// Nearest READY chunks only, then drop hits below the similarity floor.
export async function retrieveReadyChunks(
  queryEmbedding: number[],
): Promise<RetrievedChunk[]> {
  const literal = formatVectorLiteral(queryEmbedding);
  const rows = await prisma.$queryRawUnsafe<
    Array<{
      chunkId: string;
      chunkIndex: number;
      documentId: string;
      originalFilename: string;
      excerpt: string;
      similarity: number;
    }>
  >(
    `
    SELECT
      c.id AS "chunkId",
      c.index AS "chunkIndex",
      c."documentId" AS "documentId",
      d."originalFilename" AS "originalFilename",
      c.content AS excerpt,
      (1 - (c.embedding <=> $1::vector)) AS similarity
    FROM "DocumentChunk" c
    INNER JOIN "Document" d ON d.id = c."documentId"
    WHERE d.status = 'READY'
      AND c.embedding IS NOT NULL
    ORDER BY c.embedding <=> $1::vector
    LIMIT $2
    `,
    literal,
    config.retrievalTopK,
  );

  return rows
    .map((row) => ({
      ...row,
      similarity: Number(row.similarity),
    }))
    .filter((row) => row.similarity >= config.retrievalMinSimilarity);
}
