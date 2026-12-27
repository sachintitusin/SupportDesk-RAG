import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { DocumentStatus } from "@prisma/client";
import { retrieveBm25Candidates } from "../src/answers/lexicalRetrieval.js";
import { ADMIN_EMAIL, prisma, resetDatabase, seedAdministrator } from "./helpers.js";

async function adminId(): Promise<string> {
  const admin = await prisma.user.findFirstOrThrow({
    where: { email: ADMIN_EMAIL },
  });
  return admin.id;
}

async function seedChunk(options: {
  filename: string;
  status: DocumentStatus;
  content: string;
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

  return {
    documentId: document.id,
    chunkId: document.chunks[0]!.id,
  };
}

describe("BM25 lexical retrieval", () => {
  beforeEach(async () => {
    await resetDatabase();
    await seedAdministrator();
  });

  it("TS-007: retrieves a READY chunk that contains an exact policy token from the question", async () => {
    const ready = await seedChunk({
      filename: "refund.txt",
      status: DocumentStatus.READY,
      content: "Policy POL-ZX9 allows refunds within 30 days.",
    });

    const results = await retrieveBm25Candidates("What does POL-ZX9 say about refunds?");

    assert.equal(results.some((row) => row.chunkId === ready.chunkId), true);
  });

  it("TS-021: still retrieves a READY chunk when the question includes function words the chunk does not contain", async () => {
    const ready = await seedChunk({
      filename: "policy.txt",
      status: DocumentStatus.READY,
      content: "POL-REFUND covers unused items.",
    });

    const results = await retrieveBm25Candidates("what is the POL-REFUND policy?");

    assert.equal(results.some((row) => row.chunkId === ready.chunkId), true);
  });

  it("TS-003: does not retrieve chunks from PROCESSING or FAILED documents", async () => {
    await seedChunk({
      filename: "processing.txt",
      status: DocumentStatus.PROCESSING,
      content: "Secret token PROCUNIQ77 must not be retrieved.",
    });
    await seedChunk({
      filename: "failed.txt",
      status: DocumentStatus.FAILED,
      content: "Secret token FAILUNIQ88 must not be retrieved.",
    });
    const ready = await seedChunk({
      filename: "ready.txt",
      status: DocumentStatus.READY,
      content: "Public token READYUNIQ99 may be retrieved.",
    });

    const processingHits = await retrieveBm25Candidates("PROCUNIQ77");
    const failedHits = await retrieveBm25Candidates("FAILUNIQ88");
    const readyHits = await retrieveBm25Candidates("READYUNIQ99");

    assert.deepEqual(processingHits, []);
    assert.deepEqual(failedHits, []);
    assert.equal(readyHits.some((row) => row.chunkId === ready.chunkId), true);
  });

  it("TS-022: returns at most 20 BM25 candidates when more READY chunks match", async () => {
    for (let index = 0; index < 21; index += 1) {
      await seedChunk({
        filename: `match-${index}.txt`,
        status: DocumentStatus.READY,
        content: `Shared lexical token MANY-MATCH-55 appears in chunk ${index}.`,
      });
    }

    const results = await retrieveBm25Candidates("MANY-MATCH-55");

    assert.equal(results.length, 20);
  });

  it("TS-013: uses the default ParadeDB index and any-token match without pdb.parse", async () => {
    const indexes = await prisma.$queryRaw<Array<{ indexdef: string }>>`
      SELECT indexdef
      FROM pg_indexes
      WHERE tablename = 'DocumentChunk'
        AND indexname = 'DocumentChunk_paradedb_idx'
    `;

    assert.equal(indexes.length, 1);
    assert.match(indexes[0]!.indexdef, /USING paradedb \(id, content\)/i);
    assert.equal(/stem|stopword|english/i.test(indexes[0]!.indexdef), false);

    const source = readFileSync(
      fileURLToPath(new URL("../src/answers/lexicalRetrieval.ts", import.meta.url)),
      "utf8",
    );
    assert.match(source, /\|\|\|/);
    assert.equal(/pdb\.parse\s*\(/.test(source), false);
  });
});
