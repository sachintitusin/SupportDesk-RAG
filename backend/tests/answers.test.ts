import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { DocumentStatus, Role } from "@prisma/client";
import bcrypt from "bcrypt";
import request from "supertest";
import { createApp } from "../src/app.js";
import { retrieveReadyChunks } from "../src/answers/retrieval.js";
import { formatVectorLiteral } from "../src/llm/vectorLiteral.js";
import { deterministicEmbed } from "./deterministicEmbed.js";
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  loginAs,
  prisma,
  resetDatabase,
  seedAdministrator,
  useFakeLlm,
} from "./helpers.js";

const AGENT_EMAIL = "agent@example.com";
const AGENT_PASSWORD = "AgentPassword123!";

async function seedAgent(): Promise<void> {
  await prisma.user.create({
    data: {
      email: AGENT_EMAIL,
      passwordHash: await bcrypt.hash(AGENT_PASSWORD, 10),
      role: Role.SUPPORT_AGENT,
    },
  });
}

describe("agent answers", () => {
  const app = createApp();

  beforeEach(async () => {
    useFakeLlm();
    await resetDatabase();
    await seedAdministrator();
    await seedAgent();
  });

  async function agentToken(): Promise<string> {
    return loginAs(app, AGENT_EMAIL, AGENT_PASSWORD);
  }

  async function adminToken(): Promise<string> {
    return loginAs(app, ADMIN_EMAIL, ADMIN_PASSWORD);
  }

  async function uploadReadyPolicy(token: string): Promise<string> {
    const response = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${token}`)
      .attach(
        "file",
        Buffer.from("Refunds are available within 30 days of purchase."),
        "policy.txt",
      );
    assert.equal(response.status, 201);
    assert.equal(response.body.document.status, "READY");
    return response.body.document.id as string;
  }

  it("answers an agent question with citations from READY documents", async () => {
    const adminTok = await adminToken();
    const documentId = await uploadReadyPolicy(adminTok);
    const token = await agentToken();

    const response = await request(app)
      .post("/answers")
      .set("Authorization", `Bearer ${token}`)
      .send({ question: "What are the refunds available?" });

    assert.equal(response.status, 200);
    assert.equal(response.body.status, "answered");
    assert.equal(typeof response.body.answer, "string");
    assert.ok(response.body.answer.length > 0);
    assert.ok(Array.isArray(response.body.sources));
    assert.ok(response.body.sources.length >= 1);
    assert.equal(response.body.sources[0].documentId, documentId);
    assert.equal(response.body.sources[0].originalFilename, "policy.txt");
    assert.equal(typeof response.body.sources[0].chunkId, "string");
    assert.equal(typeof response.body.sources[0].chunkIndex, "number");
    assert.equal(typeof response.body.sources[0].excerpt, "string");
    assert.equal("passwordHash" in response.body, false);
  });

  it("returns insufficient evidence when no READY documents exist", async () => {
    const token = await agentToken();
    const response = await request(app)
      .post("/answers")
      .set("Authorization", `Bearer ${token}`)
      .send({ question: "What is the refund policy?" });

    assert.equal(response.status, 200);
    assert.equal(response.body.status, "insufficient_evidence");
    assert.match(String(response.body.message), /cannot answer/i);
    assert.ok(Array.isArray(response.body.sources));
  });

  it("TS-003: does not cite PROCESSING or FAILED documents", async () => {
    const adminTok = await adminToken();
    const created = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${adminTok}`)
      .attach("file", Buffer.from("Secret processing content about refunds."), "soon.txt");

    await prisma.document.update({
      where: { id: created.body.document.id },
      data: { status: DocumentStatus.PROCESSING },
    });

    await prisma.document.create({
      data: {
        originalFilename: "failed.txt",
        contentType: "text/plain",
        sizeBytes: 10,
        status: DocumentStatus.FAILED,
        failureReason: "Processing failed",
        uploadedById: (await prisma.user.findFirstOrThrow({ where: { email: ADMIN_EMAIL } })).id,
        chunks: {
          create: [{ index: 0, content: "Failed refund details should not appear." }],
        },
      },
    });

    const token = await agentToken();
    const response = await request(app)
      .post("/answers")
      .set("Authorization", `Bearer ${token}`)
      .send({ question: "Tell me about refunds" });

    assert.equal(response.status, 200);
    assert.equal(response.body.status, "insufficient_evidence");
    for (const source of response.body.sources ?? []) {
      assert.notEqual(source.documentId, created.body.document.id);
      assert.notEqual(source.originalFilename, "failed.txt");
    }
  });

  it("TS-004: forbids administrators from the ask route", async () => {
    const token = await adminToken();
    const response = await request(app)
      .post("/answers")
      .set("Authorization", `Bearer ${token}`)
      .send({ question: "What is the refund policy?" });

    assert.equal(response.status, 403);
  });

  it("TS-005: rejects unauthenticated ask requests", async () => {
    const response = await request(app)
      .post("/answers")
      .send({ question: "What is the refund policy?" });

    assert.equal(response.status, 401);
  });

  it("TS-006: rejects empty or whitespace questions", async () => {
    const token = await agentToken();

    const empty = await request(app)
      .post("/answers")
      .set("Authorization", `Bearer ${token}`)
      .send({ question: "" });
    const whitespace = await request(app)
      .post("/answers")
      .set("Authorization", `Bearer ${token}`)
      .send({ question: "   \n" });

    assert.equal(empty.status, 400);
    assert.equal(whitespace.status, 400);
  });

  async function seedReadyChunk(options: {
    filename: string;
    content: string;
    embedText?: string;
  }): Promise<{ documentId: string; chunkId: string }> {
    const document = await prisma.document.create({
      data: {
        originalFilename: options.filename,
        contentType: "text/plain",
        sizeBytes: options.content.length,
        status: DocumentStatus.READY,
        uploadedById: (
          await prisma.user.findFirstOrThrow({ where: { email: ADMIN_EMAIL } })
        ).id,
        chunks: {
          create: [{ index: 0, content: options.content }],
        },
      },
      include: { chunks: true },
    });

    const chunkId = document.chunks[0]!.id;
    await prisma.$executeRawUnsafe(
      `UPDATE "DocumentChunk" SET embedding = $1::vector WHERE id = $2`,
      formatVectorLiteral(
        deterministicEmbed(options.embedText ?? options.content),
      ),
      chunkId,
    );

    return { documentId: document.id, chunkId };
  }

  it("TS-018: returns insufficient evidence and does not call the LLM when no chunk meets either floor", async () => {
    await seedReadyChunk({
      filename: "cafeteria.txt",
      content: "Cafeteria soup is tomato on Mondays.",
    });

    let completeCalls = 0;
    useFakeLlm({
      complete: async () => {
        completeCalls += 1;
        return {
          status: "answered",
          answer: "This answer must not be generated.",
        };
      },
    });

    const token = await agentToken();
    const response = await request(app)
      .post("/answers")
      .set("Authorization", `Bearer ${token}`)
      .send({ question: "quantum payroll encryption" });

    assert.equal(response.status, 200);
    assert.equal(response.body.status, "insufficient_evidence");
    assert.equal(completeCalls, 0);
    assert.deepEqual(response.body.sources, []);
  });

  it("TS-019: does not treat weak BM25 overlap as usable evidence when the cosine floor fails", async () => {
    await seedReadyChunk({
      filename: "weak.txt",
      content: "Warehouse notes mention the word policy once.",
      embedText: "cafeteria soup tomato monday",
    });

    let completeCalls = 0;
    useFakeLlm({
      complete: async () => {
        completeCalls += 1;
        return {
          status: "answered",
          answer: "This answer must not be generated.",
        };
      },
    });

    const token = await agentToken();
    const response = await request(app)
      .post("/answers")
      .set("Authorization", `Bearer ${token}`)
      .send({ question: "policy zebra quantum encryption" });

    assert.equal(response.status, 200);
    assert.equal(response.body.status, "insufficient_evidence");
    assert.equal(completeCalls, 0);
    assert.equal(
      (response.body.sources ?? []).some(
        (source: { originalFilename: string }) =>
          source.originalFilename === "weak.txt",
      ),
      false,
    );
  });

  it("cites a READY exact-token chunk that hybrid retrieval keeps even when it is outside the current cosine top 5", async () => {
    const question = "POLSWITCH14X refund policy";

    // Cosine rank comes from embedText. BM25 still searches chunk content.
    // Decoys match the question embedding, but they do not contain the exact token.
    for (let index = 0; index < 5; index += 1) {
      await seedReadyChunk({
        filename: `decoy-${index}.txt`,
        content: `Cafeteria lunch menu notes ${index}.`,
        embedText: question,
      });
    }
    const target = await seedReadyChunk({
      filename: "target.txt",
      content: "POLSWITCH14X identifies the refund exception.",
    });

    const cosineTop5 = await retrieveReadyChunks(deterministicEmbed(question));
    assert.equal(
      cosineTop5.some((row) => row.documentId === target.documentId),
      false,
    );

    const token = await agentToken();
    const response = await request(app)
      .post("/answers")
      .set("Authorization", `Bearer ${token}`)
      .send({ question });

    assert.equal(response.status, 200);
    assert.equal(response.body.status, "answered");
    assert.equal(
      response.body.sources.some(
        (source: { documentId: string }) => source.documentId === target.documentId,
      ),
      true,
    );
    assert.equal("similarity" in (response.body.sources[0] ?? {}), false);
    assert.equal("bm25Score" in response.body, false);
  });

  it("TS-012: successful answer sources reference only READY document ids", async () => {
    const ready = await seedReadyChunk({
      filename: "ready-policy.txt",
      content: "Refunds are available within 30 days of purchase.",
    });
    await prisma.document.create({
      data: {
        originalFilename: "failed-policy.txt",
        contentType: "text/plain",
        sizeBytes: 40,
        status: DocumentStatus.FAILED,
        failureReason: "Processing failed",
        uploadedById: (
          await prisma.user.findFirstOrThrow({ where: { email: ADMIN_EMAIL } })
        ).id,
        chunks: {
          create: [
            {
              index: 0,
              content: "Failed refund details must not be cited.",
            },
          ],
        },
      },
    });

    const token = await agentToken();
    const response = await request(app)
      .post("/answers")
      .set("Authorization", `Bearer ${token}`)
      .send({ question: "What are the refunds available?" });

    assert.equal(response.status, 200);
    assert.equal(response.body.status, "answered");
    assert.ok(response.body.sources.length >= 1);

    const sourceIds = response.body.sources.map(
      (source: { documentId: string }) => source.documentId,
    );
    const readyDocuments = await prisma.document.findMany({
      where: { id: { in: sourceIds }, status: DocumentStatus.READY },
      select: { id: true },
    });
    assert.deepEqual(
      readyDocuments.map((document) => document.id).sort(),
      [...sourceIds].sort(),
    );
    assert.equal(sourceIds.includes(ready.documentId), true);
  });

  it("TS-014: ask responses do not include score, password, or API key fields", async () => {
    await seedReadyChunk({
      filename: "policy.txt",
      content: "Refunds are available within 30 days of purchase.",
    });

    const token = await agentToken();
    const answered = await request(app)
      .post("/answers")
      .set("Authorization", `Bearer ${token}`)
      .send({ question: "What are the refunds available?" });
    const insufficient = await request(app)
      .post("/answers")
      .set("Authorization", `Bearer ${token}`)
      .send({ question: "quantum payroll encryption" });

    assert.equal(answered.status, 200);
    assert.equal(answered.body.status, "answered");
    assert.equal(insufficient.status, 200);
    assert.equal(insufficient.body.status, "insufficient_evidence");

    for (const body of [answered.body, insufficient.body]) {
      const serialized = JSON.stringify(body);
      assert.equal("similarity" in body, false);
      assert.equal("bm25Score" in body, false);
      assert.equal("rrfScore" in body, false);
      assert.equal("bm25Matched" in body, false);
      assert.equal("passwordHash" in body, false);
      assert.equal("apiKey" in body, false);
      assert.equal(serialized.includes("sk-"), false);
      for (const source of body.sources ?? []) {
        assert.equal("similarity" in source, false);
        assert.equal("bm25Score" in source, false);
        assert.equal("rrfScore" in source, false);
        assert.equal("bm25Matched" in source, false);
      }
    }
  });
});
