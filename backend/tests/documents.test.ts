import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { Role } from "@prisma/client";
import bcrypt from "bcrypt";
import request from "supertest";
import { createApp } from "../src/app.js";
import { setLlmClient } from "../src/llm/llmRegistry.js";
import { createFakeLlmClient } from "./fakeLlmClient.js";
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

function textPdf(contents: string): Buffer {
  const stream = `BT /F1 24 Tf 50 80 Td (${contents}) Tj ET`;
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 300 144] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
    `4 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream\nendobj\n`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
  ];

  let body = "%PDF-1.1\n";
  const offsets = [0];
  for (const object of objects) {
    offsets.push(Buffer.byteLength(body, "utf8"));
    body += object;
  }
  const xrefStart = Buffer.byteLength(body, "utf8");
  body += `xref\n0 6\n0000000000 65535 f \n`;
  for (let i = 1; i <= 5; i += 1) {
    body += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  body += `trailer << /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(body, "utf8");
}

async function seedAgent(): Promise<void> {
  await prisma.user.create({
    data: {
      email: AGENT_EMAIL,
      passwordHash: await bcrypt.hash(AGENT_PASSWORD, 10),
      role: Role.SUPPORT_AGENT,
    },
  });
}

async function seedSecondAdministrator(): Promise<void> {
  await prisma.user.create({
    data: {
      email: SECOND_ADMIN_EMAIL,
      passwordHash: await bcrypt.hash(SECOND_ADMIN_PASSWORD, 10),
      role: Role.ADMINISTRATOR,
    },
  });
}

describe("document management", () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
    await seedAdministrator();
  });

  async function adminToken(): Promise<string> {
    return loginAs(app, ADMIN_EMAIL, ADMIN_PASSWORD);
  }

  it("uploads a txt document and marks it READY with chunks", async () => {
    const token = await adminToken();
    const response = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("Refunds are available within 30 days."), "policy.txt");

    assert.equal(response.status, 201);
    assert.equal(typeof response.body.document.id, "string");
    assert.equal(response.body.document.originalFilename, "policy.txt");
    assert.equal(response.body.document.status, "READY");
    assert.equal("passwordHash" in response.body.document, false);

    const chunks = await prisma.documentChunk.findMany({
      where: { documentId: response.body.document.id },
    });
    assert.ok(chunks.length >= 1);
    assert.equal(response.body.document.status, "READY");

    const embedded = await prisma.$queryRaw<Array<{ embedded: boolean }>>`
      SELECT (embedding IS NOT NULL) AS embedded
      FROM "DocumentChunk"
      WHERE "documentId" = ${response.body.document.id}
    `;
    assert.ok(embedded.length >= 1);
    assert.equal(embedded.every((row) => row.embedded), true);
  });

  it("marks document FAILED when embedding fails", async () => {
    setLlmClient(
      createFakeLlmClient({ embedError: new Error("embedding unavailable") }),
    );
    const token = await adminToken();
    const response = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("Text that cannot be embedded."), "fail-embed.txt");

    assert.equal(response.status, 201);
    assert.equal(response.body.document.status, "FAILED");
    assert.equal(response.body.document.retrievalEligible, false);
    useFakeLlm();
  });

  it("uploads a markdown document and marks it READY", async () => {
    const token = await adminToken();
    const response = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("# Shipping\nShips in 2 days."), "faq.md");

    assert.equal(response.status, 201);
    assert.equal(response.body.document.status, "READY");
  });

  it("uploads a text PDF and marks it READY", async () => {
    const token = await adminToken();
    const response = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", textPdf("Hello PDF"), "guide.pdf");

    assert.equal(response.status, 201);
    assert.equal(response.body.document.status, "READY");
  });

  it("accepts mixed-case extensions", async () => {
    const token = await adminToken();
    const response = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("Case insensitive type."), "Notes.TXT");

    assert.equal(response.status, 201);
    assert.equal(response.body.document.status, "READY");
  });

  it("rejects unsupported file types without storing a document", async () => {
    const token = await adminToken();
    const response = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("not a supported document"), "notes.docx");

    assert.equal(response.status, 400);
    assert.equal(await prisma.document.count(), 0);
  });

  it("rejects files larger than 10 MB without storing a document", async () => {
    const token = await adminToken();
    const response = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.alloc(10 * 1024 * 1024 + 1, 97), "big.txt");

    assert.equal(response.status, 400);
    assert.equal(await prisma.document.count(), 0);
  });

  it("rejects upload with a missing file", async () => {
    const token = await adminToken();
    const response = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 400);
  });

  it("stores empty text as FAILED and not retrieval-eligible", async () => {
    const token = await adminToken();
    const response = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("   \n"), "empty.txt");

    assert.equal(response.status, 201);
    assert.equal(response.body.document.status, "FAILED");
    assert.notEqual(response.body.document.status, "READY");
  });

  it("stores invalid PDF bytes as FAILED and not retrieval-eligible", async () => {
    const token = await adminToken();
    const response = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("this is not a pdf"), "broken.pdf");

    assert.equal(response.status, 201);
    assert.equal(response.body.document.status, "FAILED");
    assert.notEqual(response.body.document.status, "READY");
  });

  it("lists documents with metadata and status", async () => {
    const token = await adminToken();
    await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("Listed document text."), "listed.txt");

    const response = await request(app)
      .get("/documents")
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.documents.length, 1);
    assert.equal(response.body.documents[0].originalFilename, "listed.txt");
    assert.equal(response.body.documents[0].status, "READY");
    assert.equal(typeof response.body.documents[0].sizeBytes, "number");
  });

  it("returns one document by id", async () => {
    const token = await adminToken();
    const created = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("Detail document text."), "detail.txt");

    const response = await request(app)
      .get(`/documents/${created.body.document.id}`)
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.document.id, created.body.document.id);
    assert.equal(response.body.document.status, "READY");
    assert.equal("chunks" in response.body.document, false);
    assert.equal("extractedText" in response.body.document, false);
  });

  it("returns 404 for an unknown document id", async () => {
    const token = await adminToken();
    const response = await request(app)
      .get("/documents/missing-id")
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 404);
  });

  it("replaces a document, discards old chunks, and reprocesses", async () => {
    const token = await adminToken();
    const created = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("Original content for replacement."), "original.txt");

    const originalChunks = await prisma.documentChunk.findMany({
      where: { documentId: created.body.document.id },
    });
    const originalIds = originalChunks.map((chunk) => chunk.id);

    const response = await request(app)
      .put(`/documents/${created.body.document.id}`)
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("Replacement content is different."), "replacement.txt");

    assert.equal(response.status, 200);
    assert.equal(response.body.document.status, "READY");
    assert.equal(response.body.document.originalFilename, "replacement.txt");

    const remainingOriginal = await prisma.documentChunk.findMany({
      where: { id: { in: originalIds } },
    });
    assert.equal(remainingOriginal.length, 0);

    const newChunks = await prisma.documentChunk.findMany({
      where: { documentId: created.body.document.id },
    });
    assert.ok(newChunks.length >= 1);
    assert.ok(newChunks.some((chunk) => chunk.content.includes("Replacement")));
  });

  it("rejects replace with an invalid type and leaves the document unchanged", async () => {
    const token = await adminToken();
    const created = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("Keep this content."), "keep.txt");

    const response = await request(app)
      .put(`/documents/${created.body.document.id}`)
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("nope"), "keep.docx");

    assert.equal(response.status, 400);

    const current = await request(app)
      .get(`/documents/${created.body.document.id}`)
      .set("Authorization", `Bearer ${token}`);
    assert.equal(current.body.document.originalFilename, "keep.txt");
    assert.equal(current.body.document.status, "READY");
  });

  it("returns 404 when replacing an unknown document", async () => {
    const token = await adminToken();
    const response = await request(app)
      .put("/documents/missing-id")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("Replacement content."), "replacement.txt");

    assert.equal(response.status, 404);
  });

  it("hard-deletes a document and its chunks", async () => {
    const token = await adminToken();
    const created = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("Delete this document."), "delete.txt");

    const response = await request(app)
      .delete(`/documents/${created.body.document.id}`)
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 204);

    const getResponse = await request(app)
      .get(`/documents/${created.body.document.id}`)
      .set("Authorization", `Bearer ${token}`);
    assert.equal(getResponse.status, 404);

    const chunks = await prisma.documentChunk.findMany({
      where: { documentId: created.body.document.id },
    });
    assert.equal(chunks.length, 0);
  });

  it("returns 404 when removing an unknown document", async () => {
    const token = await adminToken();
    const response = await request(app)
      .delete("/documents/missing-id")
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 404);
  });

  it("allows another administrator to replace and remove a document", async () => {
    await seedSecondAdministrator();
    const firstToken = await adminToken();
    const secondToken = await loginAs(
      app,
      SECOND_ADMIN_EMAIL,
      SECOND_ADMIN_PASSWORD,
    );

    const created = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${firstToken}`)
      .attach("file", Buffer.from("Owned by company, not uploader."), "shared.txt");

    const replaced = await request(app)
      .put(`/documents/${created.body.document.id}`)
      .set("Authorization", `Bearer ${secondToken}`)
      .attach("file", Buffer.from("Updated by another administrator."), "shared.txt");
    assert.equal(replaced.status, 200);

    const removed = await request(app)
      .delete(`/documents/${created.body.document.id}`)
      .set("Authorization", `Bearer ${secondToken}`);
    assert.equal(removed.status, 204);
  });

  it("allows replace and remove while a document is PROCESSING", async () => {
    const token = await adminToken();
    const created = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("Will be marked processing."), "processing.txt");

    await prisma.document.update({
      where: { id: created.body.document.id },
      data: { status: "PROCESSING" },
    });
    const replaced = await request(app)
      .put(`/documents/${created.body.document.id}`)
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("Replaced while processing."), "processing.txt");
    assert.equal(replaced.status, 200);

    await prisma.document.update({
      where: { id: created.body.document.id },
      data: { status: "PROCESSING" },
    });

    const removed = await request(app)
      .delete(`/documents/${created.body.document.id}`)
      .set("Authorization", `Bearer ${token}`);
    assert.equal(removed.status, 204);
  });

  it("stores path-like filenames as names only", async () => {
    const token = await adminToken();
    const response = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("Safe stored name."), "..\\..\\secret.txt");

    assert.equal(response.status, 201);
    assert.equal(response.body.document.status, "READY");
    assert.match(response.body.document.originalFilename, /secret\.txt$/i);
  });

  it("forbids support agents from document routes", async () => {
    await seedAgent();
    const agentTok = await loginAs(app, AGENT_EMAIL, AGENT_PASSWORD);

    const post = await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${agentTok}`)
      .attach("file", Buffer.from("Agent upload."), "agent.txt");
    const list = await request(app)
      .get("/documents")
      .set("Authorization", `Bearer ${agentTok}`);
    const get = await request(app)
      .get("/documents/any-id")
      .set("Authorization", `Bearer ${agentTok}`);
    const put = await request(app)
      .put("/documents/any-id")
      .set("Authorization", `Bearer ${agentTok}`)
      .attach("file", Buffer.from("Agent replace."), "agent.txt");
    const del = await request(app)
      .delete("/documents/any-id")
      .set("Authorization", `Bearer ${agentTok}`);

    assert.equal(post.status, 403);
    assert.equal(list.status, 403);
    assert.equal(get.status, 403);
    assert.equal(put.status, 403);
    assert.equal(del.status, 403);
  });

  it("rejects unauthenticated document requests", async () => {
    const post = await request(app)
      .post("/documents")
      .attach("file", Buffer.from("No auth."), "anon.txt");
    const list = await request(app).get("/documents");
    const get = await request(app).get("/documents/any-id");
    const put = await request(app)
      .put("/documents/any-id")
      .attach("file", Buffer.from("No auth."), "anon.txt");
    const del = await request(app).delete("/documents/any-id");

    assert.equal(post.status, 401);
    assert.equal(list.status, 401);
    assert.equal(get.status, 401);
    assert.equal(put.status, 401);
    assert.equal(del.status, 401);
  });
});
