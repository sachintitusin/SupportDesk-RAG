export type EvidenceScores = {
  cosineSimilarity: number | null;
  bm25Matched: boolean;
  bm25Score: number | null;
};

export type EvidenceFloors = {
  minSimilarity: number;
  // Unset means the BM25 floor is inactive. Do not invent a production value here.
  minBm25?: number;
};

function passesCosineFloor(
  cosineSimilarity: number | null,
  minSimilarity: number,
): boolean {
  return cosineSimilarity !== null && cosineSimilarity >= minSimilarity;
}

function passesBm25Floor(
  bm25Matched: boolean,
  bm25Score: number | null,
  minBm25: number | undefined,
): boolean {
  // No configured floor means BM25 cannot make a chunk usable on its own.
  if (minBm25 === undefined) {
    return false;
  }

  // A missing match never passes, even if a later floor were 0.
  if (!bm25Matched || bm25Score === null) {
    return false;
  }

  return bm25Score >= minBm25;
}

// A chunk is usable if it meets the cosine floor or the configured BM25 floor.
export function isUsableEvidence(
  scores: EvidenceScores,
  floors: EvidenceFloors,
): boolean {
  return (
    passesCosineFloor(scores.cosineSimilarity, floors.minSimilarity) ||
    passesBm25Floor(scores.bm25Matched, scores.bm25Score, floors.minBm25)
  );
}
