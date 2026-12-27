import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isUsableEvidence } from "../src/answers/evidence.js";

// Labelled test-only BM25 floor. This is not a production threshold.
const TEST_ONLY_BM25_FLOOR = 1.5;
const COSINE_FLOOR = 0.35;

describe("dual-floor evidence", () => {
  it("TS-015: treats a chunk as usable when it clears the cosine floor and fails the BM25 floor", () => {
    assert.equal(
      isUsableEvidence(
        {
          cosineSimilarity: 0.8,
          bm25Matched: true,
          bm25Score: 0.2,
        },
        {
          minSimilarity: COSINE_FLOOR,
          minBm25: TEST_ONLY_BM25_FLOOR,
        },
      ),
      true,
    );
  });

  it("TS-016: treats a chunk as usable when it meets the test-only BM25 floor and fails the cosine floor", () => {
    assert.equal(
      isUsableEvidence(
        {
          cosineSimilarity: 0.1,
          bm25Matched: true,
          bm25Score: 2.4,
        },
        {
          minSimilarity: COSINE_FLOOR,
          minBm25: TEST_ONLY_BM25_FLOOR,
        },
      ),
      true,
    );
  });

  it("TS-017: rejects a BM25 candidate that meets neither floor", () => {
    assert.equal(
      isUsableEvidence(
        {
          cosineSimilarity: 0.1,
          bm25Matched: true,
          bm25Score: 0.4,
        },
        {
          minSimilarity: COSINE_FLOOR,
          minBm25: TEST_ONLY_BM25_FLOOR,
        },
      ),
      false,
    );
  });

  it("TS-026: rejects a fused candidate that fails both floors", () => {
    assert.equal(
      isUsableEvidence(
        {
          cosineSimilarity: 0.2,
          bm25Matched: false,
          bm25Score: null,
        },
        {
          minSimilarity: COSINE_FLOOR,
          minBm25: TEST_ONLY_BM25_FLOOR,
        },
      ),
      false,
    );
  });

  it("TS-028: does not treat BM25 score or BM25 match as usable when no BM25 floor is configured and cosine fails", () => {
    assert.equal(
      isUsableEvidence(
        {
          cosineSimilarity: 0.1,
          bm25Matched: true,
          bm25Score: 9.9,
        },
        {
          minSimilarity: COSINE_FLOOR,
        },
      ),
      false,
    );
  });

  it("TS-029: keeps a cosine-floor match usable when no BM25 floor is configured", () => {
    assert.equal(
      isUsableEvidence(
        {
          cosineSimilarity: 0.35,
          bm25Matched: false,
          bm25Score: null,
        },
        {
          minSimilarity: COSINE_FLOOR,
        },
      ),
      true,
    );
  });

  it("never lets a missing BM25 match pass the BM25 floor, even if the floor is 0", () => {
    assert.equal(
      isUsableEvidence(
        {
          cosineSimilarity: 0.1,
          bm25Matched: false,
          bm25Score: null,
        },
        {
          minSimilarity: COSINE_FLOOR,
          minBm25: 0,
        },
      ),
      false,
    );
  });

  it("fails the cosine floor when cosine similarity is missing", () => {
    assert.equal(
      isUsableEvidence(
        {
          cosineSimilarity: null,
          bm25Matched: true,
          bm25Score: 2.4,
        },
        {
          minSimilarity: COSINE_FLOOR,
          minBm25: TEST_ONLY_BM25_FLOOR,
        },
      ),
      true,
    );

    assert.equal(
      isUsableEvidence(
        {
          cosineSimilarity: null,
          bm25Matched: false,
          bm25Score: null,
        },
        {
          minSimilarity: COSINE_FLOOR,
        },
      ),
      false,
    );
  });
});
