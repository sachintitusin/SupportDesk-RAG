import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { DocumentStatus } from "@prisma/client";
import request from "supertest";
import { createApp } from "../src/app.js";
import {
  LexicalSearchError,
  retrieveBm25Candidates,
} from "../src/answers/lexicalRetrieval.js";
import { prisma as appPrisma } from "../src/prisma.js";
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  loginAs,
  prisma,
  resetDatabase,
  seedAdministrator,
} from "./helpers.js";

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

  it("finds existing READY chunks by BM25 when their embeddings were created earlier and have not been regenerated", async () => {
    const seeded = await seedChunk({
      filename: "already-ready.txt",
      status: DocumentStatus.READY,
      content: "The existingready photocopy token is searchable without re-embedding.",
    });

    await prisma.$executeRawUnsafe(
      `UPDATE "DocumentChunk" SET embedding = $1::vector WHERE id = $2`,
      `[${Array.from({ length: 1536 }, () => "0.01").join(",")}]`,
      seeded.chunkId,
    );

    const before = await prisma.$queryRawUnsafe<Array<{ embedding: string }>>(
      `SELECT embedding::text AS embedding
       FROM "DocumentChunk"
       WHERE id = $1`,
      seeded.chunkId,
    );

    const candidates = await retrieveBm25Candidates("existingready photocopy");
    const after = await prisma.$queryRawUnsafe<Array<{ embedding: string }>>(
      `SELECT embedding::text AS embedding
       FROM "DocumentChunk"
       WHERE id = $1`,
      seeded.chunkId,
    );

    assert.equal(typeof before[0]?.embedding, "string");
    assert.equal(
      candidates.some((candidate) => candidate.chunkId === seeded.chunkId),
      true,
    );
    assert.equal(before[0]?.embedding, after[0]?.embedding);
  });

  it("fails clearly when pg_search is missing and does not run an unfiltered chunk search", async () => {
    await seedChunk({
      filename: "ready.txt",
      status: DocumentStatus.READY,
      content: "READYFAILTOKEN should not be returned from unfiltered search.",
    });

    const original = appPrisma.$queryRawUnsafe.bind(appPrisma);
    const seenSql: string[] = [];
    appPrisma.$queryRawUnsafe = (async (sql: string, ...args: unknown[]) => {
      seenSql.push(sql);
      if (sql.includes("pg_extension") && sql.includes("pg_search")) {
        return [{ available: false }];
      }
      return original(sql, ...args);
    }) as typeof appPrisma.$queryRawUnsafe;

    try {
      await assert.rejects(
        () => retrieveBm25Candidates("READYFAILTOKEN"),
        (error: unknown) => {
          assert.equal(error instanceof LexicalSearchError, true);
          assert.match(String((error as Error).message), /pg_search/i);
          return true;
        },
      );
      assert.equal(
        seenSql.some((sql) => sql.includes('FROM "DocumentChunk"') && !sql.includes("|||")),
        false,
      );
    } finally {
      appPrisma.$queryRawUnsafe = original;
    }
  });

  it("fails clearly when the BM25 index is missing and does not run an unfiltered chunk search", async () => {
    await seedChunk({
      filename: "ready.txt",
      status: DocumentStatus.READY,
      content: "INDEXFAILTOKEN should not be returned from unfiltered search.",
    });

    const original = appPrisma.$queryRawUnsafe.bind(appPrisma);
    const seenSql: string[] = [];
    appPrisma.$queryRawUnsafe = (async (sql: string, ...args: unknown[]) => {
      seenSql.push(sql);
      if (sql.includes("DocumentChunk_paradedb_idx")) {
        return [{ available: false }];
      }
      return original(sql, ...args);
    }) as typeof appPrisma.$queryRawUnsafe;

    try {
      await assert.rejects(
        () => retrieveBm25Candidates("INDEXFAILTOKEN"),
        (error: unknown) => {
          assert.equal(error instanceof LexicalSearchError, true);
          assert.match(String((error as Error).message), /BM25 index/i);
          return true;
        },
      );
      assert.equal(
        seenSql.some((sql) => sql.includes('FROM "DocumentChunk"') && !sql.includes("|||")),
        false,
      );
    } finally {
      appPrisma.$queryRawUnsafe = original;
    }
  });

  it("TS-010: after a real replace, old READY text is not lexically retrievable and new READY text is", async () => {
    const app = createApp();
    const token = await loginAs(app, ADMIN_EMAIL, ADMIN_PASSWORD);

    const created = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${token}`)
      .attach(
        "file",
        Buffer.from("Original policy token OLDREPLACE13X must not survive replace."),
        "original-replace.txt",
      );
    assert.equal(created.status, 201);
    assert.equal(created.body.document.status, "READY");

    const before = await retrieveBm25Candidates("OLDREPLACE13X");
    assert.equal(
      before.some((row) => row.documentId === created.body.document.id),
      true,
    );

    const replaced = await request(app)
      .put(`/documents/${created.body.document.id}`)
      .set("Authorization", `Bearer ${token}`)
      .attach(
        "file",
        Buffer.from("Replacement policy token NEWREPLACE13X is now READY."),
        "replacement.txt",
      );
    assert.equal(replaced.status, 200);
    assert.equal(replaced.body.document.status, "READY");

    const oldHits = await retrieveBm25Candidates("OLDREPLACE13X");
    const newHits = await retrieveBm25Candidates("NEWREPLACE13X");
    assert.deepEqual(oldHits, []);
    assert.equal(
      newHits.some((row) => row.documentId === created.body.document.id),
      true,
    );
  });

  it("TS-011: after a real delete, the deleted document is no longer lexically retrievable", async () => {
    const app = createApp();
    const token = await loginAs(app, ADMIN_EMAIL, ADMIN_PASSWORD);

    const created = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${token}`)
      .attach(
        "file",
        Buffer.from("Deleted policy token DELETE13X must leave the lexical index."),
        "delete-me.txt",
      );
    assert.equal(created.status, 201);
    assert.equal(created.body.document.status, "READY");

    const before = await retrieveBm25Candidates("DELETE13X");
    assert.equal(
      before.some((row) => row.documentId === created.body.document.id),
      true,
    );

    const deleted = await request(app)
      .delete(`/documents/${created.body.document.id}`)
      .set("Authorization", `Bearer ${token}`);
    assert.equal(deleted.status, 204);

    const after = await retrieveBm25Candidates("DELETE13X");
    assert.deepEqual(after, []);
  });
});
