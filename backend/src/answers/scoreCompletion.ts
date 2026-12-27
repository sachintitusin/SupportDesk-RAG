import { formatVectorLiteral } from "../llm/vectorLiteral.js";
import { prisma } from "../prisma.js";
import { ensureLexicalSearchReady } from "./lexicalRetrieval.js";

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

export type Bm25MatchState = {
  bm25Matched: boolean;
  bm25Score: number | null;
};

// Score only the requested IDs. A missing row means no BM25 match, not score 0.
export async function completeBm25Scores(
  chunkIds: string[],
  question: string,
): Promise<Map<string, Bm25MatchState>> {
  const scores = new Map<string, Bm25MatchState>();
  for (const chunkId of chunkIds) {
    scores.set(chunkId, { bm25Matched: false, bm25Score: null });
  }

  if (chunkIds.length === 0) {
    return scores;
  }

  await ensureLexicalSearchReady();

  const rows = await prisma.$queryRawUnsafe<
    Array<{ chunkId: string; bm25Score: number }>
  >(
    `
    SELECT
      c.id AS "chunkId",
      pdb.score(c.id) AS "bm25Score"
    FROM "DocumentChunk" c
    INNER JOIN "Document" d ON d.id = c."documentId"
    WHERE d.status = 'READY'
      AND c.id = ANY($1::text[])
      AND c.content ||| $2
    `,
    chunkIds,
    question,
  );

  for (const row of rows) {
    if (scores.has(row.chunkId)) {
      scores.set(row.chunkId, {
        bm25Matched: true,
        bm25Score: Number(row.bm25Score),
      });
    }
  }

  return scores;
}
