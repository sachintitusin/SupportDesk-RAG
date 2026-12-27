import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { DocumentStatus } from "@prisma/client";
import {
  completeBm25Scores,
  completeCosineScores,
} from "../src/answers/scoreCompletion.js";
import { retrieveBm25Candidates } from "../src/answers/lexicalRetrieval.js";
import { retrieveSemanticCandidates } from "../src/answers/semanticRetrieval.js";
import { formatVectorLiteral } from "../src/llm/vectorLiteral.js";
import { prisma as appPrisma } from "../src/prisma.js";
import { deterministicEmbed } from "./deterministicEmbed.js";
import { ADMIN_EMAIL, prisma, resetDatabase, seedAdministrator } from "./helpers.js";

async function adminId(): Promise<string> {
  const admin = await prisma.user.findFirstOrThrow({
    where: { email: ADMIN_EMAIL },
  });
  return admin.id;
}

async function seedEmbeddedChunk(options: {
  filename: string;
  status: DocumentStatus;
  content: string;
  embedText?: string | null;
}): Promise<{ documentId: string; chunkId: string }> {
  const document = await prisma.document.create({
    data: {
      originalFilename: options.filename,
      contentType: "text/plain",
      sizeBytes: options.content.length,
      status: options.status,
      uploadedById: await adminId(),
      chunks: {
        create: [{ index: 0, content: options.content }],
      },
    },
    include: { chunks: true },
  });

  const chunkId = document.chunks[0]!.id;
  if (options.embedText !== null) {
    await prisma.$executeRawUnsafe(
      `UPDATE "DocumentChunk" SET embedding = $1::vector WHERE id = $2`,
      formatVectorLiteral(deterministicEmbed(options.embedText ?? options.content)),
      chunkId,
    );
  }

  return { documentId: document.id, chunkId };
}

describe("cosine score completion", () => {
  beforeEach(async () => {
    await resetDatabase();
    await seedAdministrator();
  });

  it("IT-H5-04: scores a BM25-only candidate from the original query embedding without a second global top-20 search", async () => {
    const query = "refund unused goods policy";
    const queryEmbedding = deterministicEmbed(query);

    for (let index = 0; index < 20; index += 1) {
      await seedEmbeddedChunk({
        filename: `near-${index}.txt`,
        status: DocumentStatus.READY,
        content: `refund unused goods policy neighbour ${index}`,
      });
    }

    const outside = await seedEmbeddedChunk({
      filename: "bm25-only.txt",
      status: DocumentStatus.READY,
      content: "ZXQBM25ONLYTOKEN warehouse badge rules",
      embedText: "ZXQBM25ONLYTOKEN warehouse badge rules",
    });

    const semanticTop20 = await retrieveSemanticCandidates(queryEmbedding);
    assert.equal(
      semanticTop20.some((row) => row.chunkId === outside.chunkId),
      false,
    );

    const completed = await completeCosineScores([outside.chunkId], queryEmbedding);
    const score = completed.get(outside.chunkId);

    assert.equal(typeof score, "number");
    assert.equal(completed.size, 1);
  });

  it("IT-H5-06: keeps the READY join so PROCESSING and FAILED chunks stay without a cosine score", async () => {
    const processing = await seedEmbeddedChunk({
      filename: "processing.txt",
      status: DocumentStatus.PROCESSING,
      content: "Processing cosine completion text",
    });
    const failed = await seedEmbeddedChunk({
      filename: "failed.txt",
      status: DocumentStatus.FAILED,
      content: "Failed cosine completion text",
    });
    const ready = await seedEmbeddedChunk({
      filename: "ready.txt",
      status: DocumentStatus.READY,
      content: "Ready cosine completion text",
    });

    const completed = await completeCosineScores(
      [processing.chunkId, failed.chunkId, ready.chunkId],
      deterministicEmbed("Ready cosine completion text"),
    );

    assert.equal(completed.get(processing.chunkId), null);
    assert.equal(completed.get(failed.chunkId), null);
    assert.equal(typeof completed.get(ready.chunkId), "number");
  });

  it("returns cosine unavailable when a READY chunk has no embedding", async () => {
    const bare = await seedEmbeddedChunk({
      filename: "bare.txt",
      status: DocumentStatus.READY,
      content: "Ready chunk without an embedding",
      embedText: null,
    });

    const completed = await completeCosineScores(
      [bare.chunkId],
      deterministicEmbed("Ready chunk without an embedding"),
    );

    assert.equal(completed.get(bare.chunkId), null);
  });

  it("IT-H5-07: completes missing cosine scores for several IDs in one batched query", async () => {
    const first = await seedEmbeddedChunk({
      filename: "one.txt",
      status: DocumentStatus.READY,
      content: "First batched cosine chunk",
    });
    const second = await seedEmbeddedChunk({
      filename: "two.txt",
      status: DocumentStatus.READY,
      content: "Second batched cosine chunk",
    });

    const original = appPrisma.$queryRawUnsafe.bind(appPrisma);
    let calls = 0;
    appPrisma.$queryRawUnsafe = ((...args: Parameters<typeof original>) => {
      calls += 1;
      return original(...args);
    }) as typeof appPrisma.$queryRawUnsafe;

    try {
      const completed = await completeCosineScores(
        [first.chunkId, second.chunkId],
        deterministicEmbed("batched cosine chunk"),
      );

      assert.equal(calls, 1);
      assert.equal(typeof completed.get(first.chunkId), "number");
      assert.equal(typeof completed.get(second.chunkId), "number");
    } finally {
      appPrisma.$queryRawUnsafe = original;
    }
  });

  it("does not add candidate IDs that were not requested", async () => {
    const requested = await seedEmbeddedChunk({
      filename: "requested.txt",
      status: DocumentStatus.READY,
      content: "Requested cosine completion chunk",
    });
    await seedEmbeddedChunk({
      filename: "other.txt",
      status: DocumentStatus.READY,
      content: "Other cosine completion chunk",
    });

    const completed = await completeCosineScores(
      [requested.chunkId],
      deterministicEmbed("Requested cosine completion chunk"),
    );

    assert.deepEqual([...completed.keys()], [requested.chunkId]);
  });
});

describe("BM25 score completion", () => {
  beforeEach(async () => {
    await resetDatabase();
    await seedAdministrator();
  });

  it("IT-H5-01: scores a cosine-only candidate outside the original BM25 top 20 with the restricted ID query", async () => {
    const question = "TOPBM25TOKEN refund policy";

    for (let index = 0; index < 20; index += 1) {
      await seedEmbeddedChunk({
        filename: `bm25-near-${index}.txt`,
        status: DocumentStatus.READY,
        content: `TOPBM25TOKEN TOPBM25TOKEN TOPBM25TOKEN refund policy neighbour ${index}`,
        embedText: null,
      });
    }

    const outside = await seedEmbeddedChunk({
      filename: "cosine-only.txt",
      status: DocumentStatus.READY,
      content: "TOPBM25TOKEN appears once in this weaker lexical chunk",
      embedText: null,
    });

    const bm25Top20 = await retrieveBm25Candidates(question);
    assert.equal(
      bm25Top20.some((row) => row.chunkId === outside.chunkId),
      false,
    );

    const completed = await completeBm25Scores([outside.chunkId], question);
    const state = completed.get(outside.chunkId);

    assert.equal(state?.bm25Matched, true);
    assert.equal(typeof state?.bm25Score, "number");
    assert.equal(completed.size, 1);
  });

  it("IT-H5-02: reuses the original question text with the same any-token match", async () => {
    const ready = await seedEmbeddedChunk({
      filename: "policy.txt",
      status: DocumentStatus.READY,
      content: "POL-REFUND covers unused items.",
      embedText: null,
    });

    const completed = await completeBm25Scores(
      [ready.chunkId],
      "what is the POL-REFUND policy?",
    );

    assert.equal(completed.get(ready.chunkId)?.bm25Matched, true);
    assert.equal(typeof completed.get(ready.chunkId)?.bm25Score, "number");
  });

  it("IT-H5-03: records a non-matching READY candidate as unmatched with a null score, not zero", async () => {
    const ready = await seedEmbeddedChunk({
      filename: "other.txt",
      status: DocumentStatus.READY,
      content: "Warehouse lighting must be inspected every quarter.",
      embedText: null,
    });

    const completed = await completeBm25Scores(
      [ready.chunkId],
      "POL-ZX9-NOMATCH",
    );
    const state = completed.get(ready.chunkId);

    assert.equal(state?.bm25Matched, false);
    assert.equal(state?.bm25Score, null);
    assert.notEqual(state?.bm25Score, 0);
  });

  it("IT-H5-06: keeps the READY join so PROCESSING and FAILED chunks stay unmatched", async () => {
    const processing = await seedEmbeddedChunk({
      filename: "processing.txt",
      status: DocumentStatus.PROCESSING,
      content: "READYBM25TOKEN processing chunk",
      embedText: null,
    });
    const failed = await seedEmbeddedChunk({
      filename: "failed.txt",
      status: DocumentStatus.FAILED,
      content: "READYBM25TOKEN failed chunk",
      embedText: null,
    });
    const ready = await seedEmbeddedChunk({
      filename: "ready.txt",
      status: DocumentStatus.READY,
      content: "READYBM25TOKEN ready chunk",
      embedText: null,
    });

    const completed = await completeBm25Scores(
      [processing.chunkId, failed.chunkId, ready.chunkId],
      "READYBM25TOKEN",
    );

    assert.deepEqual(completed.get(processing.chunkId), {
      bm25Matched: false,
      bm25Score: null,
    });
    assert.deepEqual(completed.get(failed.chunkId), {
      bm25Matched: false,
      bm25Score: null,
    });
    assert.equal(completed.get(ready.chunkId)?.bm25Matched, true);
  });

  it("IT-H5-07: completes missing BM25 scores for several IDs in one batched query", async () => {
    const first = await seedEmbeddedChunk({
      filename: "one.txt",
      status: DocumentStatus.READY,
      content: "BATCHBM25TOKEN first chunk",
      embedText: null,
    });
    const second = await seedEmbeddedChunk({
      filename: "two.txt",
      status: DocumentStatus.READY,
      content: "BATCHBM25TOKEN second chunk",
      embedText: null,
    });

    const original = appPrisma.$queryRawUnsafe.bind(appPrisma);
    let scoringCalls = 0;
    appPrisma.$queryRawUnsafe = ((sql: string, ...args: unknown[]) => {
      if (typeof sql === "string" && sql.includes("pdb.score") && sql.includes("ANY")) {
        scoringCalls += 1;
      }
      return original(sql, ...args);
    }) as typeof appPrisma.$queryRawUnsafe;

    try {
      const completed = await completeBm25Scores(
        [first.chunkId, second.chunkId],
        "BATCHBM25TOKEN",
      );

      assert.equal(scoringCalls, 1);
      assert.equal(completed.get(first.chunkId)?.bm25Matched, true);
      assert.equal(completed.get(second.chunkId)?.bm25Matched, true);
    } finally {
      appPrisma.$queryRawUnsafe = original;
    }
  });
});

