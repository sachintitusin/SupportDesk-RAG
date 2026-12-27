import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { config, loadRetrievalConfig } from "../src/config.js";

describe("retrieval config defaults", () => {
  it("uses 20 candidates per branch, RRF k 60, equal weights, and final top-k 5", () => {
    const retrieval = loadRetrievalConfig({});

    assert.equal(retrieval.retrievalCandidateLimit, 20);
    assert.equal(retrieval.retrievalRrfK, 60);
    assert.equal(retrieval.retrievalBm25Weight, 1);
    assert.equal(retrieval.retrievalSemanticWeight, 1);
    assert.equal(retrieval.retrievalBm25Weight, retrieval.retrievalSemanticWeight);
    assert.equal(retrieval.retrievalTopK, 5);
    assert.equal(retrieval.retrievalMinSimilarity, 0.35);
  });

  it("leaves the BM25 floor unset when RETRIEVAL_MIN_BM25 is missing or blank", () => {
    assert.equal(loadRetrievalConfig({}).retrievalMinBm25, undefined);
    assert.equal(
      loadRetrievalConfig({ RETRIEVAL_MIN_BM25: "" }).retrievalMinBm25,
      undefined,
    );
    assert.equal(
      loadRetrievalConfig({ RETRIEVAL_MIN_BM25: "   " }).retrievalMinBm25,
      undefined,
    );
  });

  it("does not treat an unset BM25 floor as 0 or as the cosine floor", () => {
    const retrieval = loadRetrievalConfig({});

    assert.notEqual(retrieval.retrievalMinBm25, 0);
    assert.notEqual(retrieval.retrievalMinBm25, retrieval.retrievalMinSimilarity);
  });

  it("reads configured retrieval values from the environment", () => {
    const retrieval = loadRetrievalConfig({
      RETRIEVAL_CANDIDATE_LIMIT: "12",
      RETRIEVAL_RRF_K: "40",
      RETRIEVAL_BM25_WEIGHT: "2",
      RETRIEVAL_SEMANTIC_WEIGHT: "3",
      RETRIEVAL_TOP_K: "4",
      RETRIEVAL_MIN_SIMILARITY: "0.5",
      RETRIEVAL_MIN_BM25: "1.25",
    });

    assert.equal(retrieval.retrievalCandidateLimit, 12);
    assert.equal(retrieval.retrievalRrfK, 40);
    assert.equal(retrieval.retrievalBm25Weight, 2);
    assert.equal(retrieval.retrievalSemanticWeight, 3);
    assert.equal(retrieval.retrievalTopK, 4);
    assert.equal(retrieval.retrievalMinSimilarity, 0.5);
    assert.equal(retrieval.retrievalMinBm25, 1.25);
  });

  it("exposes the same retrieval fields on the process config object", () => {
    assert.equal(typeof config.retrievalCandidateLimit, "number");
    assert.equal(typeof config.retrievalRrfK, "number");
    assert.equal(typeof config.retrievalBm25Weight, "number");
    assert.equal(typeof config.retrievalSemanticWeight, "number");
    assert.equal(typeof config.retrievalTopK, "number");
    assert.equal(typeof config.retrievalMinSimilarity, "number");
    assert.ok(
      config.retrievalMinBm25 === undefined ||
        typeof config.retrievalMinBm25 === "number",
    );
  });

  it("documents the retrieval defaults in .env.example without a production BM25 floor", () => {
    const example = readFileSync(
      fileURLToPath(new URL("../.env.example", import.meta.url)),
      "utf8",
    );

    assert.match(example, /^RETRIEVAL_CANDIDATE_LIMIT="20"$/m);
    assert.match(example, /^RETRIEVAL_RRF_K="60"$/m);
    assert.match(example, /^RETRIEVAL_BM25_WEIGHT="1"$/m);
    assert.match(example, /^RETRIEVAL_SEMANTIC_WEIGHT="1"$/m);
    assert.match(example, /^RETRIEVAL_TOP_K="5"$/m);
    assert.match(example, /^RETRIEVAL_MIN_SIMILARITY="0.35"$/m);
    assert.equal(/^RETRIEVAL_MIN_BM25=/m.test(example), false);
  });
});
