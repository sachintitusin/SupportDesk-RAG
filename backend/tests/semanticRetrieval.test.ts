import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { DocumentStatus } from "@prisma/client";
import { retrieveReadyChunks } from "../src/answers/retrieval.js";
import { retrieveSemanticCandidates } from "../src/answers/semanticRetrieval.js";
import { formatVectorLiteral } from "../src/llm/vectorLiteral.js";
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
  embedText?: string;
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
  await prisma.$executeRawUnsafe(
    `UPDATE "DocumentChunk" SET embedding = $1::vector WHERE id = $2`,
    formatVectorLiteral(deterministicEmbed(options.embedText ?? options.content)),
    chunkId,
  );

  return { documentId: document.id, chunkId };
}

describe("semantic cosine retrieval", () => {
  beforeEach(async () => {
    await resetDatabase();
    await seedAdministrator();
  });

  it("TS-008: surfaces a READY chunk when the question is a paraphrase ranked highly by the test embedder", async () => {
    const intended = await seedEmbeddedChunk({
      filename: "refunds.txt",
      status: DocumentStatus.READY,
      content: "Customers can send unused goods back for a refund within 30 days.",
    });
    await seedEmbeddedChunk({
      filename: "lighting.txt",
      status: DocumentStatus.READY,
      content: "Warehouse lighting must be inspected every quarter.",
    });

    const results = await retrieveSemanticCandidates(
      deterministicEmbed("Can a buyer return unused goods and get a refund?"),
    );

    assert.equal(results[0]?.chunkId, intended.chunkId);
  });

  it("returns below-floor cosine hits so they can still enter fusion", async () => {
    const weak = await seedEmbeddedChunk({
      filename: "weak.txt",
      status: DocumentStatus.READY,
      content: "Cafeteria soup is tomato on Mondays.",
      embedText: "unrelated cafeteria soup tokens",
    });

    const queryEmbedding = deterministicEmbed("quantum payroll encryption斑马");
    const semantic = await retrieveSemanticCandidates(queryEmbedding);
    const currentAskPath = await retrieveReadyChunks(queryEmbedding);

    assert.equal(semantic.some((row) => row.chunkId === weak.chunkId), true);
    assert.ok((semantic.find((row) => row.chunkId === weak.chunkId)?.similarity ?? 1) < 0.35);
    assert.equal(currentAskPath.some((row) => row.chunkId === weak.chunkId), false);
  });

  it("TS-022: returns at most 20 semantic candidates when more READY chunks exist", async () => {
    for (let index = 0; index < 21; index += 1) {
      await seedEmbeddedChunk({
        filename: `semantic-${index}.txt`,
        status: DocumentStatus.READY,
        content: `Shared semantic refund policy text number ${index}.`,
      });
    }

    const results = await retrieveSemanticCandidates(
      deterministicEmbed("shared semantic refund policy"),
    );

    assert.equal(results.length, 20);
  });

  it("does not retrieve PROCESSING or FAILED documents", async () => {
    await seedEmbeddedChunk({
      filename: "processing.txt",
      status: DocumentStatus.PROCESSING,
      content: "Processing refund secret PROCVEC11.",
    });
    await seedEmbeddedChunk({
      filename: "failed.txt",
      status: DocumentStatus.FAILED,
      content: "Failed refund secret FAILVEC22.",
    });
    const ready = await seedEmbeddedChunk({
      filename: "ready.txt",
      status: DocumentStatus.READY,
      content: "Ready refund policy text READYVEC33.",
    });

    const results = await retrieveSemanticCandidates(
      deterministicEmbed("Ready refund policy text READYVEC33."),
    );

    assert.equal(results.some((row) => row.chunkId === ready.chunkId), true);
    assert.equal(
      results.every((row) => row.originalFilename === "ready.txt"),
      true,
    );
  });
});
