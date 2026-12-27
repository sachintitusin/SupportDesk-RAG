import { prisma } from "../prisma.js";
import { config } from "../config.js";

export type Bm25Candidate = {
  chunkId: string;
  chunkIndex: number;
  documentId: string;
  originalFilename: string;
  excerpt: string;
  bm25Score: number;
};

// READY-only BM25 search. The raw question is bound to |||; pdb.parse is not used.
export async function retrieveBm25Candidates(
  question: string,
  limit: number = config.retrievalCandidateLimit,
): Promise<Bm25Candidate[]> {
  const rows = await prisma.$queryRawUnsafe<
    Array<{
      chunkId: string;
      chunkIndex: number;
      documentId: string;
      originalFilename: string;
      excerpt: string;
      bm25Score: number;
    }>
  >(
    `
    SELECT
      c.id AS "chunkId",
      c.index AS "chunkIndex",
      c."documentId" AS "documentId",
      d."originalFilename" AS "originalFilename",
      c.content AS excerpt,
      pdb.score(c.id) AS "bm25Score"
    FROM "DocumentChunk" c
    INNER JOIN "Document" d ON d.id = c."documentId"
    WHERE d.status = 'READY'
      AND c.content ||| $1
    ORDER BY pdb.score(c.id) DESC
    LIMIT $2
    `,
    question,
    limit,
  );

  return rows.map((row) => ({
    ...row,
    bm25Score: Number(row.bm25Score),
  }));
}
