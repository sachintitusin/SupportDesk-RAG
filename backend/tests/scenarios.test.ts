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
const SECOND_ADMIN_EMAIL = "admin2@example.com";
const SECOND_ADMIN_PASSWORD = "AdminPassword123!";

/**
 * Domain scenarios SCN-002 through SCN-007 as an explicit review suite.
 * Uses the fake LLM so CI does not call OpenAI.
 */
describe("domain scenarios SCN-002–SCN-007", () => {
  const app = createApp();

  beforeEach(async () => {
    useFakeLlm();
    await resetDatabase();
    await seedAdministrator();
    await prisma.user.create({
      data: {
        email: AGENT_EMAIL,
        passwordHash: await bcrypt.hash(AGENT_PASSWORD, 10),
        role: Role.SUPPORT_AGENT,
      },
    });
  });

  async function adminToken(): Promise<string> {
    return loginAs(app, ADMIN_EMAIL, ADMIN_PASSWORD);
  }

  async function agentToken(): Promise<string> {
    return loginAs(app, AGENT_EMAIL, AGENT_PASSWORD);
  }

  it("SCN-002: agent gets answer assistance from admin-added READY documents", async () => {
    const adminTok = await adminToken();
    const uploaded = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${adminTok}`)
      .attach(
        "file",
        Buffer.from("Refunds are available within 30 days of purchase."),
        "policy.txt",
      );
    assert.equal(uploaded.status, 201);
    assert.equal(uploaded.body.document.status, "READY");

    const response = await request(app)
      .post("/answers")
      .set("Authorization", `Bearer ${await agentToken()}`)
      .send({ question: "What are the refunds available?" });

    assert.equal(response.status, 200);
    assert.equal(response.body.status, "answered");
    assert.ok(response.body.sources.length >= 1);
    assert.equal(response.body.sources[0].documentId, uploaded.body.document.id);
  });

  it("SCN-003: support agent cannot add, replace, or remove documents", async () => {
    const adminTok = await adminToken();
    const created = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${adminTok}`)
      .attach("file", Buffer.from("Company policy text."), "policy.txt");
    assert.equal(created.status, 201);

    const agentTok = await agentToken();
    const post = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${agentTok}`)
      .attach("file", Buffer.from("Agent upload."), "agent.txt");
    const put = await request(app)
      .put(`/documents/${created.body.document.id}`)
      .set("Authorization", `Bearer ${agentTok}`)
      .attach("file", Buffer.from("Agent replace."), "agent.txt");
    const del = await request(app)
      .delete(`/documents/${created.body.document.id}`)
      .set("Authorization", `Bearer ${agentTok}`);

    assert.equal(post.status, 403);
    assert.equal(put.status, 403);
    assert.equal(del.status, 403);
  });

  it("SCN-004: second administrator can replace and remove another admin's document", async () => {
    await prisma.user.create({
      data: {
        email: SECOND_ADMIN_EMAIL,
        passwordHash: await bcrypt.hash(SECOND_ADMIN_PASSWORD, 10),
        role: Role.ADMINISTRATOR,
      },
    });

    const firstTok = await adminToken();
    const created = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${firstTok}`)
      .attach("file", Buffer.from("Owned by company."), "shared.txt");
    assert.equal(created.status, 201);

    const secondTok = await loginAs(app, SECOND_ADMIN_EMAIL, SECOND_ADMIN_PASSWORD);
    const replaced = await request(app)
      .put(`/documents/${created.body.document.id}`)
      .set("Authorization", `Bearer ${secondTok}`)
      .attach("file", Buffer.from("Updated by second administrator."), "shared.txt");
    assert.equal(replaced.status, 200);

    const removed = await request(app)
      .delete(`/documents/${created.body.document.id}`)
      .set("Authorization", `Bearer ${secondTok}`);
    assert.equal(removed.status, 204);
  });

  it("SCN-005: insufficient evidence when documents cannot support an answer", async () => {
    const response = await request(app)
      .post("/answers")
      .set("Authorization", `Bearer ${await agentToken()}`)
      .send({ question: "What is the hardware warranty for printers?" });

    assert.equal(response.status, 200);
    assert.equal(response.body.status, "insufficient_evidence");
    assert.match(String(response.body.message), /cannot answer/i);
  });

  it("SCN-006: successful answer always includes supporting sources", async () => {
    const adminTok = await adminToken();
    await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${adminTok}`)
      .attach(
        "file",
        Buffer.from("Shipping usually takes two business days."),
        "shipping.txt",
      );

    const response = await request(app)
      .post("/answers")
      .set("Authorization", `Bearer ${await agentToken()}`)
      .send({ question: "How many days does shipping usually take?" });

    assert.equal(response.status, 200);
    assert.equal(response.body.status, "answered");
    assert.ok(Array.isArray(response.body.sources));
    assert.ok(response.body.sources.length >= 1);
    assert.equal(typeof response.body.sources[0].excerpt, "string");
    assert.equal(typeof response.body.sources[0].originalFilename, "string");
  });

  it("SCN-007: PROCESSING and FAILED documents are not retrieved or cited", async () => {
    const adminTok = await adminToken();
    const processing = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${adminTok}`)
      .attach(
        "file",
        Buffer.from("Refunds details while still processing."),
        "processing.txt",
      );
    assert.equal(processing.status, 201);

    await prisma.document.update({
      where: { id: processing.body.document.id },
      data: { status: DocumentStatus.PROCESSING },
    });

    const admin = await prisma.user.findFirstOrThrow({
      where: { email: ADMIN_EMAIL },
    });
    await prisma.document.create({
      data: {
        originalFilename: "failed.txt",
        contentType: "text/plain",
        sizeBytes: 20,
        status: DocumentStatus.FAILED,
        failureReason: "Processing failed",
        uploadedById: admin.id,
        chunks: {
          create: [{ index: 0, content: "Failed refund content must not be cited." }],
        },
      },
    });

    const response = await request(app)
      .post("/answers")
      .set("Authorization", `Bearer ${await agentToken()}`)
      .send({ question: "Tell me about refunds" });

    assert.equal(response.status, 200);
    assert.equal(response.body.status, "insufficient_evidence");
    for (const source of response.body.sources ?? []) {
      assert.notEqual(source.documentId, processing.body.document.id);
      assert.notEqual(source.originalFilename, "failed.txt");
    }
  });
});
