import { formatVectorLiteral } from "../llm/vectorLiteral.js";
import { prisma } from "../prisma.js";
import { config } from "../config.js";

export type SemanticCandidate = {
  chunkId: string;
  chunkIndex: number;
  documentId: string;
  originalFilename: string;
  excerpt: string;
  similarity: number;
};

// READY cosine candidates for hybrid fusion. Do not apply RETRIEVAL_MIN_SIMILARITY here.
export async function retrieveSemanticCandidates(
  queryEmbedding: number[],
  limit: number = config.retrievalCandidateLimit,
): Promise<SemanticCandidate[]> {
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
    limit,
  );

  return rows.map((row) => ({
    ...row,
    similarity: Number(row.similarity),
  }));
}
