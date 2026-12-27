import { formatVectorLiteral } from "../llm/vectorLiteral.js";
import { prisma } from "../prisma.js";
import { config } from "../config.js";
import { isUsableEvidence } from "./evidence.js";
import {
  ensureLexicalSearchReady,
  retrieveBm25Candidates,
} from "./lexicalRetrieval.js";
import { fuseWithRrf } from "./rrf.js";
import {
  completeBm25Scores,
  completeCosineScores,
} from "./scoreCompletion.js";
import { retrieveSemanticCandidates } from "./semanticRetrieval.js";

export type RetrievedChunk = {
  chunkId: string;
  chunkIndex: number;
  documentId: string;
  originalFilename: string;
  excerpt: string;
  similarity: number;
};

export type HybridRetrievedChunk = Omit<RetrievedChunk, "similarity"> & {
  similarity: number | null;
};

export type HybridRetrievalOptions = {
  minBm25?: number;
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

// Hybrid path: 20+20 candidates, RRF, score completion, dual floor, then top-k.
// Ask uses this path. retrieveReadyChunks remains the previous cosine-only helper.
export async function retrieveHybridChunks(
  question: string,
  queryEmbedding: number[],
  options: HybridRetrievalOptions = {},
): Promise<HybridRetrievedChunk[]> {
  await ensureLexicalSearchReady();

  const bm25Candidates = await retrieveBm25Candidates(question);
  const semanticCandidates = await retrieveSemanticCandidates(queryEmbedding);
  const fused = fuseWithRrf(bm25Candidates, semanticCandidates, {
    k: config.retrievalRrfK,
    bm25Weight: config.retrievalBm25Weight,
    semanticWeight: config.retrievalSemanticWeight,
  });

  const fusedIds = fused.map((row) => row.chunkId);
  const semanticById = new Map(
    semanticCandidates.map((row) => [row.chunkId, row]),
  );
  const bm25ById = new Map(bm25Candidates.map((row) => [row.chunkId, row]));
  const chunkById = new Map(
    [...bm25Candidates, ...semanticCandidates].map((row) => [row.chunkId, row]),
  );

  const missingCosineIds = fusedIds.filter((chunkId) => !semanticById.has(chunkId));
  const missingBm25Ids = fusedIds.filter((chunkId) => !bm25ById.has(chunkId));
  const completedCosine = await completeCosineScores(
    missingCosineIds,
    queryEmbedding,
  );
  const completedBm25 = await completeBm25Scores(missingBm25Ids, question);

  const minBm25 = options.minBm25 ?? config.retrievalMinBm25;
  const eligible: HybridRetrievedChunk[] = [];

  for (const fusedRow of fused) {
    const chunk = chunkById.get(fusedRow.chunkId);
    if (!chunk) {
      continue;
    }

    const similarity =
      semanticById.get(fusedRow.chunkId)?.similarity ??
      completedCosine.get(fusedRow.chunkId) ??
      null;
    const bm25State = bm25ById.has(fusedRow.chunkId)
      ? {
          bm25Matched: true,
          bm25Score: bm25ById.get(fusedRow.chunkId)!.bm25Score,
        }
      : (completedBm25.get(fusedRow.chunkId) ?? {
          bm25Matched: false,
          bm25Score: null,
        });

    if (
      !isUsableEvidence(
        {
          cosineSimilarity: similarity,
          bm25Matched: bm25State.bm25Matched,
          bm25Score: bm25State.bm25Score,
        },
        {
          minSimilarity: config.retrievalMinSimilarity,
          minBm25,
        },
      )
    ) {
      continue;
    }

    eligible.push({
      chunkId: chunk.chunkId,
      chunkIndex: chunk.chunkIndex,
      documentId: chunk.documentId,
      originalFilename: chunk.originalFilename,
      excerpt: chunk.excerpt,
      similarity,
    });

    if (eligible.length === config.retrievalTopK) {
      break;
    }
  }

  return eligible;
}
