// One chunk from a ranked retrieval list. Rank comes from list position, not from this object.
export type RrfCandidate = {
  chunkId: string;
};

// Same chunk after fusion, with its combined RRF score.
export type FusedRrfCandidate = RrfCandidate & {
  rrfScore: number;
};

export type RrfOptions = {
  k?: number;
  bm25Weight?: number;
  semanticWeight?: number;
};

// Rank 1 is the best hit. A higher rank number means a weaker hit, so the score gets smaller.
function contribution(weight: number, k: number, rank: number): number {
  return weight / (k + rank);
}

// Walk one ranked list and add that list's RRF points into the shared score map.
function addBranch(
  scores: Map<string, number>,
  ranked: RrfCandidate[],
  weight: number,
  k: number,
): void {
  // Guard in case the same chunk id shows up twice in this one list.
  // BM25 and cosine search are not expected to do that.
  const seen = new Set<string>();

  ranked.forEach((candidate, index) => {
    if (seen.has(candidate.chunkId)) {
      return;
    }
    seen.add(candidate.chunkId);

    // Lists are 0-based in JavaScript, but RRF ranks start at 1.
    const rank = index + 1;

    // If this chunk was already scored by the other list, keep that score and add this one.
    const current = scores.get(candidate.chunkId) ?? 0;
    scores.set(candidate.chunkId, current + contribution(weight, k, rank));
  });
}

// Merge the BM25 list and the semantic list into one ranked list.
// A chunk found in both lists is kept once, and its score is the sum of both contributions.
export function fuseWithRrf(
  bm25Ranked: RrfCandidate[],
  semanticRanked: RrfCandidate[],
  options: RrfOptions = {},
): FusedRrfCandidate[] {
  const k = options.k ?? 60;
  const bm25Weight = options.bm25Weight ?? 1;
  const semanticWeight = options.semanticWeight ?? 1;

  // chunkId -> total RRF score so far
  const scores = new Map<string, number>();

  addBranch(scores, bm25Ranked, bm25Weight, k);
  addBranch(scores, semanticRanked, semanticWeight, k);

  return [...scores.entries()]
    .map(([chunkId, rrfScore]) => ({ chunkId, rrfScore }))
    .sort((left, right) => {
      // Highest fused score first.
      if (right.rrfScore !== left.rrfScore) {
        return right.rrfScore - left.rrfScore;
      }
      // If two chunks tie, keep a stable order by id.
      return left.chunkId.localeCompare(right.chunkId);
    });
}
