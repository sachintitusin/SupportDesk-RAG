import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { DocumentStatus } from "@prisma/client";
import {
  LexicalSearchError,
  retrieveBm25Candidates,
} from "../src/answers/lexicalRetrieval.js";
import { prisma as appPrisma } from "../src/prisma.js";
import {
  retrieveHybridChunks,
  retrieveReadyChunks,
} from "../src/answers/retrieval.js";
import { fuseWithRrf } from "../src/answers/rrf.js";
import { retrieveSemanticCandidates } from "../src/answers/semanticRetrieval.js";
import { formatVectorLiteral } from "../src/llm/vectorLiteral.js";
import { deterministicEmbed } from "./deterministicEmbed.js";
import { ADMIN_EMAIL, prisma, resetDatabase, seedAdministrator } from "./helpers.js";

// Labelled test-only BM25 floor. This is not a production threshold.
const TEST_ONLY_BM25_FLOOR = 0.0001;

async function adminId(): Promise<string> {
  const admin = await prisma.user.findFirstOrThrow({
    where: { email: ADMIN_EMAIL },
  });
  return admin.id;
}

async function seedEmbeddedChunk(options: {
  filename: string;
  status?: DocumentStatus;
  content: string;
  embedText?: string;
}): Promise<{ documentId: string; chunkId: string }> {
  const document = await prisma.document.create({
    data: {
      originalFilename: options.filename,
      contentType: "text/plain",
      sizeBytes: options.content.length,
      status: options.status ?? DocumentStatus.READY,
      uploadedById: await adminId(),
      chunks: {
        create: [{ index: 0, content: options.content }],
      },
    },
    include: { chunks: true },
  });

  const chunkId = document.chunks[0]!.id;
  await prisma.$executeRawUnsafe(
    `UPDATE "DocumentChunk" SET embedding = $1::vector WHERE id = $2`,
    formatVectorLiteral(deterministicEmbed(options.embedText ?? options.content)),
    chunkId,
  );

  return { documentId: document.id, chunkId };
}

describe("hybrid retrieval orchestration", () => {
  beforeEach(async () => {
    await resetDatabase();
    await seedAdministrator();
  });

  it("TS-022: still returns at most five eligible chunks when each branch has more than 20 READY matches", async () => {
    for (let index = 0; index < 21; index += 1) {
      await seedEmbeddedChunk({
        filename: `many-${index}.txt`,
        content: `Shared hybrid token MANYHYBRID77 refund policy text ${index}.`,
      });
    }

    const question = "MANYHYBRID77 refund policy";
    const results = await retrieveHybridChunks(
      question,
      deterministicEmbed(question),
    );

    assert.ok(results.length <= 5);
    assert.equal((await retrieveBm25Candidates(question)).length, 20);
    assert.equal(
      (await retrieveSemanticCandidates(deterministicEmbed(question))).length,
      20,
    );
  });

  it("TS-023: keeps a chunk found on both branches once", async () => {
    const shared = await seedEmbeddedChunk({
      filename: "shared.txt",
      content: "SHAREDHYBRID88 refunds are available within 30 days.",
    });
    await seedEmbeddedChunk({
      filename: "other.txt",
      content: "Warehouse lighting must be inspected every quarter.",
    });

    const question = "SHAREDHYBRID88 refunds available";
    const results = await retrieveHybridChunks(
      question,
      deterministicEmbed(question),
    );

    assert.equal(
      results.filter((row) => row.chunkId === shared.chunkId).length,
      1,
    );
  });

  it("TS-024: keeps a BM25 candidate eligible when it misses the semantic top 20 and meets the test-only BM25 floor", async () => {
    const question = "ZXQHYBRID24 refund policy alpha beta gamma";
    const queryEmbedding = deterministicEmbed(question);

    for (let index = 0; index < 20; index += 1) {
      await seedEmbeddedChunk({
        filename: `near-${index}.txt`,
        content: `WAREHOUSEFILLERTOKEN lighting inspection notes ${index}`,
        embedText: "refund unrelated",
      });
    }

    const bm25Only = await seedEmbeddedChunk({
      filename: "bm25-only.txt",
      content: "ZXQHYBRID24 warehouse badge rules",
      embedText: "ZXQHYBRID24 warehouse badge rules",
    });

    const semanticTop20 = await retrieveSemanticCandidates(queryEmbedding);
    assert.equal(
      semanticTop20.some((row) => row.chunkId === bm25Only.chunkId),
      false,
    );

    const withoutFloor = await retrieveHybridChunks(question, queryEmbedding);
    assert.equal(
      withoutFloor.some((row) => row.chunkId === bm25Only.chunkId),
      false,
    );

    const withTestFloor = await retrieveHybridChunks(question, queryEmbedding, {
      minBm25: TEST_ONLY_BM25_FLOOR,
    });
    assert.equal(
      withTestFloor.some((row) => row.chunkId === bm25Only.chunkId),
      true,
    );
  });

  it("TS-025: returns at most five eligible chunks in fused rank order", async () => {
    for (let index = 0; index < 6; index += 1) {
      await seedEmbeddedChunk({
        filename: `eligible-${index}.txt`,
        content: `ELIGIBLEHYBRID99 refund policy text ${index}.`,
      });
    }

    const question = "ELIGIBLEHYBRID99 refund policy";
    const queryEmbedding = deterministicEmbed(question);
    const results = await retrieveHybridChunks(question, queryEmbedding);
    const fused = fuseWithRrf(
      await retrieveBm25Candidates(question),
      await retrieveSemanticCandidates(queryEmbedding),
    );

    assert.equal(results.length, 5);
    const fusedIds = fused.map((row) => row.chunkId);
    const resultIds = results.map((row) => row.chunkId);
    assert.deepEqual(
      resultIds,
      fusedIds.filter((chunkId) => resultIds.includes(chunkId)).slice(0, 5),
    );
  });

  it("IT-H5-05: does not add candidate IDs or change fused order among eligible chunks", async () => {
    await seedEmbeddedChunk({
      filename: "one.txt",
      content: "ORDERHYBRID11 refund policy alpha",
    });
    await seedEmbeddedChunk({
      filename: "two.txt",
      content: "ORDERHYBRID11 refund policy beta",
    });
    await seedEmbeddedChunk({
      filename: "three.txt",
      content: "Unrelated warehouse lighting inspection notes",
    });

    const question = "ORDERHYBRID11 refund policy";
    const queryEmbedding = deterministicEmbed(question);
    const results = await retrieveHybridChunks(question, queryEmbedding);
    const fusedIds = fuseWithRrf(
      await retrieveBm25Candidates(question),
      await retrieveSemanticCandidates(queryEmbedding),
    ).map((row) => row.chunkId);

    for (const row of results) {
      assert.equal(fusedIds.includes(row.chunkId), true);
    }

    const resultIds = results.map((row) => row.chunkId);
    assert.deepEqual(
      resultIds,
      fusedIds.filter((chunkId) => resultIds.includes(chunkId)),
    );
  });

  it("leaves the current Ask retrieval path on top-5 cosine search with the similarity floor", async () => {
    await seedEmbeddedChunk({
      filename: "weak.txt",
      content: "Cafeteria soup is tomato on Mondays.",
      embedText: "unrelated cafeteria soup tokens",
    });

    const current = await retrieveReadyChunks(
      deterministicEmbed("quantum payroll encryption"),
    );
    assert.deepEqual(current, []);
  });

  it("fails clearly when lexical infrastructure is missing and does not fall back to semantic-only retrieval", async () => {
    await seedEmbeddedChunk({
      filename: "ready.txt",
      content: "Hybrid fallback must not return this READY chunk.",
    });

    const original = appPrisma.$queryRawUnsafe.bind(appPrisma);
    appPrisma.$queryRawUnsafe = (async (sql: string, ...args: unknown[]) => {
      if (sql.includes("pg_extension") && sql.includes("pg_search")) {
        return [{ available: false }];
      }
      return original(sql, ...args);
    }) as typeof appPrisma.$queryRawUnsafe;

    try {
      await assert.rejects(
        () =>
          retrieveHybridChunks(
            "Hybrid fallback must not return this READY chunk.",
            deterministicEmbed("Hybrid fallback must not return this READY chunk."),
          ),
        (error: unknown) => {
          assert.equal(error instanceof LexicalSearchError, true);
          assert.match(String((error as Error).message), /pg_search/i);
          return true;
        },
      );
    } finally {
      appPrisma.$queryRawUnsafe = original;
    }
  });
});
