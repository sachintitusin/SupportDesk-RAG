import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { DocumentStatus, Role } from "@prisma/client";
import bcrypt from "bcrypt";
import request from "supertest";
import { createApp } from "../src/app.js";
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

  it("does not cite PROCESSING or FAILED documents", async () => {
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

  it("forbids administrators from the ask route", async () => {
    const token = await adminToken();
    const response = await request(app)
      .post("/answers")
      .set("Authorization", `Bearer ${token}`)
      .send({ question: "What is the refund policy?" });

    assert.equal(response.status, 403);
  });

  it("rejects unauthenticated ask requests", async () => {
    const response = await request(app)
      .post("/answers")
      .send({ question: "What is the refund policy?" });

    assert.equal(response.status, 401);
  });

  it("rejects empty or whitespace questions", async () => {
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
});
