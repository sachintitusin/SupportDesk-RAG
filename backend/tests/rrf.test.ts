import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fuseWithRrf } from "../src/answers/rrf.js";

describe("RRF fusion", () => {
  it("scores a rank with weight / (k + rank) using 1-based ranks", () => {
    const fused = fuseWithRrf(
      [{ chunkId: "only-bm25" }],
      [],
      { k: 60, bm25Weight: 1, semanticWeight: 1 },
    );

    assert.equal(fused.length, 1);
    assert.equal(fused[0]?.chunkId, "only-bm25");
    assert.equal(fused[0]?.rrfScore, 1 / (60 + 1));
  });

  it("keeps a chunk that appears in both lists once and sums both contributions", () => {
    const fused = fuseWithRrf(
      [{ chunkId: "shared" }, { chunkId: "bm25-only" }],
      [{ chunkId: "shared" }, { chunkId: "semantic-only" }],
      { k: 60, bm25Weight: 1, semanticWeight: 1 },
    );

    const shared = fused.filter((row) => row.chunkId === "shared");
    assert.equal(shared.length, 1);
    assert.equal(shared[0]?.rrfScore, 1 / (60 + 1) + 1 / (60 + 1));
    assert.deepEqual(
      fused.map((row) => row.chunkId).sort(),
      ["bm25-only", "semantic-only", "shared"],
    );
  });

  it("prefers a chunk present in both lists over a chunk present in only one list, all else equal", () => {
    const fused = fuseWithRrf(
      [{ chunkId: "both" }, { chunkId: "bm25-only" }],
      [{ chunkId: "both" }, { chunkId: "semantic-only" }],
      { k: 60, bm25Weight: 1, semanticWeight: 1 },
    );

    assert.equal(fused[0]?.chunkId, "both");
    assert.ok((fused[0]?.rrfScore ?? 0) > (fused[1]?.rrfScore ?? 0));
  });

  it("applies unequal branch weights independently", () => {
    const fused = fuseWithRrf(
      [{ chunkId: "bm25-first" }],
      [{ chunkId: "semantic-first" }],
      { k: 60, bm25Weight: 2, semanticWeight: 1 },
    );

    assert.equal(fused[0]?.chunkId, "bm25-first");
    assert.equal(fused[0]?.rrfScore, 2 / (60 + 1));
    assert.equal(fused[1]?.chunkId, "semantic-first");
    assert.equal(fused[1]?.rrfScore, 1 / (60 + 1));
  });

  it("returns the other branch unchanged in RRF order when one list is empty", () => {
    const fused = fuseWithRrf(
      [],
      [{ chunkId: "first" }, { chunkId: "second" }],
      { k: 60, bm25Weight: 1, semanticWeight: 1 },
    );

    assert.deepEqual(
      fused.map((row) => row.chunkId),
      ["first", "second"],
    );
    assert.equal(fused[0]?.rrfScore, 1 / (60 + 1));
    assert.equal(fused[1]?.rrfScore, 1 / (60 + 2));
  });
});
